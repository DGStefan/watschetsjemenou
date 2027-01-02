import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import type { PhasePayload, RevealChain, RevealPayload } from "@krabbelketen/shared";
import { Game, type GameEmitter, type RoundScore } from "./Game";
import { Player } from "./Player";
import { config } from "./config";

/** Emitter die de fase-payloads per socket onthoudt, voor assertions. */
class CapturingEmitter implements GameEmitter {
  readonly phases = new Map<string, PhasePayload>();
  sendPhase(socketId: string, payload: PhasePayload): void {
    this.phases.set(socketId, payload);
  }
  sendPassing(_message: string): void {}
  sendReveal(_payload: RevealPayload): void {}
}

function makePlayers(n: number): Player[] {
  return Array.from(
    { length: n },
    (_, i) => new Player(`id${i}`, i, `sock${i}`, `speler${i}`, "a01"),
  );
}

test("eerste tekenfase stuurt de categorie van het startwoord mee", () => {
  const players = makePlayers(2); // even: fase 0 is meteen tekenen
  const emitter = new CapturingEmitter();
  const game = new Game(players, emitter, () => {});

  // aap -> animals, aardappel -> food-drink
  game.start(["aap", "aardappel"]);

  assert.equal(emitter.phases.get("sock0")?.type, "draw");
  assert.equal(emitter.phases.get("sock0")?.category, "animals");
  assert.equal(emitter.phases.get("sock1")?.category, "food-drink");
  game.stop();
});

test("relay-fase stuurt geen categorie mee (alleen de eerste tekenfase)", () => {
  const players = makePlayers(3); // oneven: fase 0 is relay
  const emitter = new CapturingEmitter();
  const game = new Game(players, emitter, () => {});

  game.start(["aap", "aardappel", "beer"]);

  assert.equal(emitter.phases.get("sock0")?.type, "relay");
  assert.equal(emitter.phases.get("sock0")?.category, undefined);
  game.stop();
});

/**
 * Speelt een potje met 4 spelers. In het boekje van speler 0 (startwoord
 * "mummie") zijn de gokken `first` en `last`; de andere boekjes gaan steeds mis.
 */
function playMummie(t: TestContext, first: string, last: string) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const players = makePlayers(4);
  let result:
    | { chains: RevealChain[]; points: number[]; reasons: RoundScore["reasons"][] }
    | undefined;
  const game = new Game(players, new CapturingEmitter(), (chains, scores) => {
    result = {
      chains,
      points: scores.map((s) => s.points),
      reasons: scores.map((s) => s.reasons),
    };
  });
  game.start(["mummie", "aap", "aardappel", "fiets"]);

  for (let phase = 0; phase < 4; phase++) {
    players.forEach((player, p) => {
      // Per fase andere onzin, anders raadt fase 3 de gok uit fase 1 goed.
      let value = phase % 2 === 0 ? "tekening" : (phase === 1 ? "q" : "z").repeat(12);
      // In fase i werkt speler i aan het boekje van speler 0.
      if (p === phase && phase === 1) value = first;
      if (p === phase && phase === 3) value = last;
      game.submit(player.id, value);
    });
    t.mock.timers.tick(config.passMs);
  }
  assert.ok(result, "potje is niet afgerond");
  const guesses = result.chains[0].entries.filter((e) => e.type === "guess");
  return { matches: guesses.map((g) => g.match), guesses, ...result };
}

test("afgedwaald, maar de laatste raadt alsnog het startwoord: goed + punten", (t) => {
  const { matches, points } = playMummie(t, "spook", "mummie");
  assert.deepEqual(matches, ["wrong", "exact"]);
  // speler 0: startwoord klopt aan het eind; speler 3: rader. Speler 2 tekende
  // "spook" en dat is niet geraden, dus die krijgt niets.
  assert.deepEqual(points, [4, 0, 0, 2]);
});

test("mummy telt als goed voor mummie, en andersom", (t) => {
  const { matches, points } = playMummie(t, "mummy", "mummie");
  assert.deepEqual(matches, ["exact", "exact"]);
  assert.deepEqual(points, [6, 2, 2, 2]);
});

test("het afgedwaalde woord goed raden blijft goed, zonder startwoord-bonus", (t) => {
  const { matches, points } = playMummie(t, "spook", "spook");
  assert.deepEqual(matches, ["wrong", "exact"]);
  assert.deepEqual(points, [0, 0, 2, 2]);
});

test("een gok die nergens op lijkt blijft fout", (t) => {
  const { matches, points } = playMummie(t, "spook", "vrachtwagen");
  assert.deepEqual(matches, ["wrong", "wrong"]);
  assert.deepEqual(points, [0, 0, 0, 0]);
});

test("twee keer niets invullen levert geen punten op", (t) => {
  const { matches, points } = playMummie(t, "", "");
  assert.deepEqual(matches, ["wrong", "wrong"]);
  assert.deepEqual(points, [0, 0, 0, 0]);
});

test("inzending intrekken: de fase wacht en de nieuwe inzending telt", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const players = makePlayers(2);
  const emitter = new CapturingEmitter();
  let chains: RevealChain[] = [];
  const game = new Game(players, emitter, (c) => {
    chains = c;
  });
  game.start(["aap", "beer"]);

  game.submit("id0", "eerste");
  game.unsubmit("id0");
  game.submit("id1", "x");
  t.mock.timers.tick(config.passMs);
  assert.equal(emitter.phases.get("sock0")?.index, 0, "fase had moeten wachten");

  game.submit("id0", "tweede");
  game.unsubmit("id0"); // te laat: iedereen was klaar, de fase is voorbij
  t.mock.timers.tick(config.passMs);
  assert.equal(emitter.phases.get("sock0")?.index, 1);

  game.submit("id0", "a");
  game.submit("id1", "b");
  t.mock.timers.tick(config.passMs);
  assert.equal(chains[0].entries[1].value, "tweede");
});

test("lollie/lolly na afdwalen: rader en tekenaar krijgen punten", (t) => {
  const { matches, points } = playMummie(t, "Lollie", "Lolly");
  assert.deepEqual(matches, ["wrong", "exact"]);
  assert.deepEqual(points, [0, 0, 2, 2]);
});

test("fase stuurt de resterende tijd mee, ook bij opnieuw sturen", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const drawMs = config.drawSeconds * 1000;
  const emitter = new CapturingEmitter();
  const game = new Game(makePlayers(2), emitter, () => {});
  game.start(["aap", "beer"]);
  assert.equal(emitter.phases.get("sock0")?.remainingMs, drawMs);

  t.mock.timers.tick(5000);
  game.resendStateTo("sock0");
  assert.equal(emitter.phases.get("sock0")?.remainingMs, drawMs - 5000);

  // In de marge na afloop wordt de resterende tijd niet negatief.
  t.mock.timers.tick(drawMs - 5000 + 500);
  game.resendStateTo("sock0");
  assert.equal(emitter.phases.get("sock0")?.remainingMs, 0);
  game.stop();
});

test("terugkerende speler krijgt zijn eigen inzending terug", () => {
  const emitter = new CapturingEmitter();
  const game = new Game(makePlayers(2), emitter, () => {});
  game.start(["aap", "beer"]);
  game.submit("id0", "tekening");
  game.resendStateTo("sock0");
  game.resendStateTo("sock1");
  assert.equal(emitter.phases.get("sock0")?.submission, "tekening");
  assert.equal(emitter.phases.get("sock1")?.submission, undefined);
  game.stop();
});

test("opnieuw insturen vervangt de vorige inzending", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const emitter = new CapturingEmitter();
  const game = new Game(makePlayers(2), emitter, () => {});
  game.start(["aap", "beer"]);
  game.submit("id0", "oud");
  game.submit("id0", "nieuw");
  game.submit("id1", "x");
  t.mock.timers.tick(config.passMs);
  // In fase 1 raadt speler 1 de tekening van speler 0.
  assert.deepEqual(emitter.phases.get("sock1")?.prompt, {
    kind: "image",
    dataUrl: "nieuw",
  });
  game.stop();
});

test("elk potje heeft een eigen gameId", () => {
  const emitter = new CapturingEmitter();
  const ids = [1, 2].map(() => {
    const game = new Game(makePlayers(2), emitter, () => {});
    game.start(["aap", "beer"]);
    game.stop();
    return emitter.phases.get("sock0")?.gameId;
  });
  assert.notEqual(ids[0], undefined);
  assert.notEqual(ids[0], ids[1]);
});

test("bij elke gok staat wie waarvoor punten verdient", (t) => {
  const { guesses, reasons } = playMummie(t, "mummy", "mummie");
  const award = (name: string, points: number, reason: string) => ({
    name,
    avatar: "a01",
    points,
    reason,
  });
  assert.deepEqual(guesses[0].awards, [
    award("speler1", 2, "guessed"),
    award("speler0", 2, "drawn"),
  ]);
  assert.deepEqual(guesses[1].awards, [
    award("speler3", 2, "guessed"),
    award("speler2", 2, "drawn"),
    award("speler0", 4, "survived"), // startwoord klopt nog aan het eind
  ]);
  assert.deepEqual(reasons, [
    { drawn: 2, survived: 4 },
    { guessed: 2 },
    { drawn: 2 },
    { guessed: 2 },
  ]);
});

test("geen gok ingestuurd: leeg in de onthulling, zonder punten", (t) => {
  const { guesses } = playMummie(t, "", "vrachtwagen");
  assert.equal(guesses[0].value, "");
  assert.equal(guesses[0].match, "wrong");
  assert.deepEqual(guesses[0].awards, []);
});

test("met veel spelers stopt een boekje na een vast aantal rondes", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const play = (n: number) => {
    const players = makePlayers(n);
    const emitter = new CapturingEmitter();
    let chains: RevealChain[] | undefined;
    const game = new Game(players, emitter, (result) => (chains = result));
    game.start(players.map(() => "aap"));
    const types: string[] = [];
    while (!chains) {
      const phase = emitter.phases.get("sock0")!;
      types.push(phase.type);
      assert.equal(phase.total, Math.min(n, config.maxPhases));
      for (const player of players) game.submit(player.id, "x");
      t.mock.timers.tick(config.passMs);
    }
    for (const chain of chains) {
      const by = chain.entries.slice(1).map((entry) => entry.by);
      assert.equal(new Set(by).size, by.length, "niemand krijgt een boekje twee keer");
      assert.equal(chain.entries.at(-1)?.type, "guess");
    }
    return types.join(" ");
  };
  const six = "draw guess draw guess draw guess";
  assert.equal(play(5), "relay draw guess draw guess");
  assert.equal(play(6), six);
  assert.equal(play(7), six, "zonder 'kijk en geef door'");
  assert.equal(play(12), six);
});
