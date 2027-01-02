import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import type { PagePayload, PhasePayload, RevealChain } from "@krabbelketen/shared";
import { config } from "./config";
import type { Shuffle } from "./Deck";
import { Room, type RoomEmitter } from "./Room";

test("elk potje krijgt een nieuw geschudde doorgeefvolgorde", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const ids = ["a", "b", "c", "d"];
  const orders = [
    ["c", "a", "d", "b"],
    ["b", "d", "a", "c"],
  ];
  let round = 0;
  const shuffle = ((items: readonly { id: string }[]) =>
    orders[round++].map((id) => items.find((p) => p.id === id)!)) as Shuffle;

  let chains: RevealChain[] = [];
  const emitter: RoomEmitter = {
    sendPhase: (_socketId: string, _payload: PhasePayload) => {},
    sendPassing: () => {},
    sendPage: () => {},
    sendReveal: (reveal) => {
      chains = reveal.chains;
    },
  };

  const room = new Room("TEST", shuffle);
  for (const id of ids) room.addPlayer(id, `sock-${id}`, id, "a01");

  for (const order of orders) {
    room.startGame(emitter);
    for (let phase = 0; phase < ids.length; phase++) {
      for (const id of ids) room.submit(id, "x");
      t.mock.timers.tick(config.passMs);
    }
    assert.equal(room.status, "reveal");
    // Het eerste boekje gaat precies in de geschudde volgorde rond, en elk
    // boekje komt nog steeds bij iedereen langs.
    assert.deepEqual(chains[0].entries.slice(1).map((e) => e.by), order);
    for (const chain of chains) {
      assert.deepEqual(chain.entries.slice(1).map((e) => e.by).sort(), ids);
    }
    // De lobby zelf verandert niet van volgorde.
    assert.deepEqual(room.waitingPayload().players, ids);
    room.resetToWaiting();
  }
});

test("een weggevallen speler doet niet mee aan het volgende potje", () => {
  const emitter: RoomEmitter = {
    sendPhase: () => {},
    sendPassing: () => {},
    sendPage: () => {},
    sendReveal: () => {},
  };
  const room = new Room("TEST");
  for (const id of ["a", "b", "c"]) room.addPlayer(id, `sock-${id}`, id, "a01");
  room.startGame(emitter);
  room.playerGone("b", 0);
  room.playerGone("c", 0);
  room.reconnect("c", "sock-c2", "c", "a01"); // op tijd terug: blijft
  assert.ok(room.getPlayer("b"), "tijdens het potje blijft de plek bestaan");

  room.resetToWaiting(config.lobbyGraceMs);
  assert.deepEqual(room.waitingPayload().players, ["a", "c"]);
});

/** Een room waarin een potje net is afgelopen; iedereen ziet de eerste tekening. */
function revealing(t: TestContext, ids: string[]) {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const pages: PagePayload[] = [];
  const phases: PhasePayload[] = [];
  const emitter: RoomEmitter = {
    ...SILENT,
    sendPhase: (_socketId, phase) => phases.push(phase),
    sendPage: (page) => pages.push(page),
  };
  const room = new Room("TEST");
  for (const id of ids) room.addPlayer(id, `sock-${id}`, `naam-${id}`, "a01");
  room.startGame(emitter);
  for (let phase = 0; phase < ids.length; phase++) {
    for (const id of ids) room.submit(id, "x");
    t.mock.timers.tick(config.passMs);
  }
  assert.equal(room.status, "reveal");
  const page = () => room.currentReveal()?.page;
  return { room, emitter, pages, phases, page, tick: (ms: number) => t.mock.timers.tick(ms) };
}

test("de boekjes bladeren vanzelf, voor iedereen gelijk", (t) => {
  const { room, pages, page, tick } = revealing(t, ["a", "b"]);
  // 2 boekjes x (tekening + gok) = bladzijde 0 t/m 3, en 4 is het scorebord.
  assert.equal(page(), 0);
  assert.equal(room.currentReveal()?.nextInMs, config.guessAfterMs);
  tick(config.guessAfterMs - 1);
  assert.equal(page(), 0);
  tick(1);
  assert.equal(page(), 1, "de gok");
  tick(1000);
  assert.equal(room.currentReveal()?.nextInMs, config.nextBookMs - 1000, "wie terugkomt loopt gelijk");
  tick(config.nextBookMs - 1000);
  assert.equal(page(), 2, "het volgende boekje");
  tick(config.guessAfterMs);
  tick(config.nextBookMs);
  tick(60_000);
  assert.deepEqual(pages.map((p) => p.page), [1, 2, 3, 4], "het scorebord blijft staan");
  assert.equal(pages.at(-1)?.nextInMs, null);
});

test("na een boekje blijft het iets langer staan dan tussen twee tekeningen", (t) => {
  const { room, tick } = revealing(t, ["a", "b", "c", "d"]); // twee tekeningen per boekje
  const next = () => room.currentReveal()?.nextInMs;
  assert.ok(config.nextBookMs > config.nextDrawingMs);
  tick(config.guessAfterMs);
  assert.equal(next(), config.nextDrawingMs);
  tick(config.nextDrawingMs);
  tick(config.guessAfterMs);
  assert.equal(next(), config.nextBookMs, "het boekje is uit");
  room.dispose();
});

test("de leider versnelt en pauzeert de boekjes", (t) => {
  const { room, page, tick } = revealing(t, ["a", "b", "c", "d"]);
  assert.equal(room.turner?.name, "naam-a");
  assert.equal(room.nextPage("b", 0), false, "alleen de leider");
  assert.equal(room.pause("b", true), false);

  tick(config.guessAfterMs / 2);
  assert.equal(room.nextPage("a", 0), true);
  assert.equal(room.nextPage("a", 0), false, "dubbele tik");
  assert.equal(page(), 1);
  tick(config.nextDrawingMs - 1);
  assert.equal(page(), 1, "de tijd begint opnieuw");

  assert.equal(room.pause("a", true), true);
  tick(600_000);
  assert.equal(page(), 1);
  assert.equal(room.currentReveal()?.nextInMs, null);
  assert.equal(room.nextPage("a", 1), true, "zelf doorgaan kan ook op pauze");
  tick(600_000);
  assert.equal(page(), 2);
  room.pause("a", false);
  tick(config.guessAfterMs);
  assert.equal(page(), 3);

  room.pause("a", true);
  room.playerGone("a");
  assert.equal(room.turner?.name, "naam-b", "leider weg: een ander neemt het over");
  assert.equal(room.pause("b", false), true);
  room.reconnect("a", "sock-a2", "naam-a", "a01", true);
  assert.equal(room.turner?.name, "naam-a");
  room.dispose();
  tick(60_000);
  assert.equal(page(), 3, "na opruimen loopt er niets meer");
});

/** Iedereen is klaar met bladeren, en de leider staat al in de lobby. */
function waitingForReaders(t: TestContext) {
  const all = revealing(t, ["a", "b", "c"]);
  all.tick(config.relaySeconds * 1000 + 600_000);
  for (let i = 0; i < 20; i++) all.tick(config.nextDrawingMs);
  all.room.backToLobby("a");
  return { ...all, left: () => all.room.waitingPayload().startInMs };
}

test("wie nog kijkt, krijgt tijd voordat het potje begint", (t) => {
  const { room, emitter, tick, left } = waitingForReaders(t);
  assert.equal(left(), null);
  room.requestStart("b", emitter);
  assert.equal(left(), null, "alleen de leider");
  room.requestStart("a", emitter);
  assert.equal(left(), config.startDelayMs);
  tick(5000);
  room.requestStart("a", emitter);
  assert.equal(left(), config.startDelayMs - 5000, "nog eens tikken begint niet opnieuw");

  assert.equal(room.extendStart("a"), false, "wie klaar is, rekt niet");
  assert.equal(room.extendStart("b"), true);
  assert.equal(room.extendStart("b"), false, "één keer per speler");
  assert.equal(left(), config.startDelayMs - 5000 + config.startExtraMs);
  tick(config.startDelayMs - 5000 + config.startExtraMs - 1);
  assert.equal(room.status, "waiting");
  tick(1);
  assert.equal(room.status, "playing");
  assert.equal(left(), null);
  room.dispose();
});

test("is iedereen klaar, dan begint het potje meteen", (t) => {
  const { room, emitter, phases } = waitingForReaders(t);
  room.requestStart("a", emitter);
  room.backToLobby("b");
  assert.equal(room.status, "waiting");
  phases.length = 0;
  room.backToLobby("c");
  assert.equal(room.status, "playing");
  assert.equal(phases.length, 3);
  room.dispose();
});

test("de leider kan de afteller stoppen", (t) => {
  const { room, emitter, tick, left } = waitingForReaders(t);
  room.requestStart("a", emitter);
  assert.equal(room.cancelStart("b"), false);
  assert.equal(room.cancelStart("a"), true);
  assert.equal(left(), null);
  tick(600_000);
  assert.equal(room.status, "waiting");
  room.backToLobby("b");
  room.backToLobby("c");
  assert.equal(room.status, "waiting", "begint niet vanzelf");
  room.requestStart("a", emitter);
  assert.equal(room.status, "playing", "niemand kijkt meer: meteen");
  room.dispose();
});

test("valt iedereen weg tijdens het aftellen, dan begint er niets", (t) => {
  const { room, emitter, tick, left } = waitingForReaders(t);
  room.requestStart("a", emitter);
  room.removePlayer("b");
  room.removePlayer("c");
  assert.equal(room.status, "waiting");
  assert.equal(left(), null);
  tick(600_000);
  assert.equal(room.status, "waiting");
});

test("een gezichtje blijft bij de tekening staan", (t) => {
  const { room, tick } = revealing(t, ["a", "b"]);
  const seen = () => room.currentReveal()?.reactions.map((r) => `${r.name} ${r.reaction} ${r.page}`);
  const sent = { nr: 1, name: "naam-a", avatar: "a01", reaction: "wow", page: 0 };
  assert.deepEqual(room.react("a", "wow", 0, 1000), sent);
  assert.equal(room.react("a", "sick", 0, 3999), null, "binnen 3 seconden op dezelfde tekening");
  assert.ok(room.react("b", "sick", 0, 1100), "een ander mag wel meteen");
  assert.equal(room.react("a", "wow", 2, 9000), null, "die tekening is nog niet geweest");
  tick(config.guessAfterMs);
  tick(config.nextBookMs);
  assert.ok(room.react("a", "wow", 2, 1200), "op een andere tekening mag ook meteen");
  assert.ok(room.react("a", "puzzled", 0, 4000), "terugkijken en van mening veranderen");
  assert.deepEqual(seen(), ["naam-b sick 0", "naam-a wow 2", "naam-a puzzled 0"]);

  assert.equal(room.react("a", "<b>" as never, 0, 9000), null, "onbekende reactie");
  for (const wrong of [1, 4, -2, 0.5, NaN]) {
    assert.equal(room.react("a", "wow", wrong, 9000), null, "geen tekening");
  }
  assert.equal(room.react("x", "wow", 0, 9000), null, "onbekende speler");
  room.dispose();
});

const SILENT: RoomEmitter = {
  sendPhase: () => {},
  sendPassing: () => {},
  sendPage: () => {},
  sendReveal: () => {},
};
const GRACE = config.lobbyGraceMs;

/** Een room met spelers die op tijdstip 0 binnenkwamen; `leader` geeft de naam terug. */
function lobby(...ids: string[]) {
  const room = new Room("TEST");
  for (const id of ids) room.addPlayer(id, `sock-${id}`, id, "a01", false, 0);
  const leader = () => {
    const { leader, scores } = room.waitingPayload(0);
    return scores.find((s) => s.nr === leader)?.name;
  };
  const nr = (id: string) => room.getPlayer(id)!.nr;
  return { room, leader, nr };
}

test("de eerste speler is de leider", () => {
  const { room, leader } = lobby("a", "b");
  assert.equal(leader(), "a");
  assert.ok(room.isLeader("a"));
  assert.ok(!room.isLeader("b"));
});

test("een leider die even wegvalt houdt zijn plek", () => {
  const { room, leader } = lobby("a", "b", "c");
  room.playerGone("a", 1000);
  room.dropGone(1000 + GRACE - 1);
  assert.equal(leader(), "a");
  room.reconnect("a", "nieuw", "a", "a01", false, 1000 + GRACE - 1);
  room.dropGone(1000 + GRACE);
  assert.equal(leader(), "a");
  assert.deepEqual(room.waitingPayload(0).players, ["a", "b", "c"]);
});

test("blijft de leider weg, dan neemt de langst aanwezige het over", () => {
  const { room, leader } = lobby("a", "b", "c");
  room.playerGone("b", 900); // ook weg, dus niet aan de beurt
  room.playerGone("a", 1000);
  room.dropGone(1000 + GRACE);
  assert.equal(leader(), "c");
  room.addPlayer("a", "nieuw", "a", "a01", false, 20000);
  assert.equal(leader(), "c", "terugkomen verandert niets");
});

test("verlaat de leider de room, dan is er meteen een nieuwe", () => {
  const { room, leader } = lobby("a", "b");
  room.removePlayer("a", 1000);
  assert.equal(leader(), "b");
});

test("valt de leider tijdens een potje weg, dan blijft zijn plek in het potje", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { room, leader } = lobby("a", "b");
  room.startGame(SILENT, 0);
  room.playerGone("a", 1000);
  room.dropGone(1000 + GRACE);
  assert.ok(room.getPlayer("a"), "de ketens moeten blijven kloppen");
  assert.equal(leader(), "b");
  room.dispose();
});

test("alleen de leider geeft de leiding door, aan iemand die er is", () => {
  const { room, leader, nr } = lobby("a", "b", "c");
  assert.ok(!room.makeLeader("b", nr("c"), 0));
  assert.ok(!room.makeLeader("a", 999, 0));
  room.playerGone("c", 0);
  assert.ok(!room.makeLeader("a", nr("c"), 0));
  assert.ok(room.makeLeader("a", nr("b"), 0));
  assert.equal(leader(), "b");
});

test("wie weg is telt niet mee om te kunnen starten", () => {
  const { room } = lobby("a", "b");
  assert.ok(room.canStart);
  room.playerGone("b", 0);
  assert.ok(!room.canStart);
});

test("na een minuut wachten mag een ander de leiding overnemen", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const wait = config.takeoverMs;
  const { room, leader } = lobby("a", "b", "c");
  assert.ok(!room.takeLead("b", wait - 1000));
  room.setDifficulty("geavanceerd", 5000); // de leider is er dus nog
  assert.ok(!room.takeLead("b", wait));
  assert.ok(room.takeLead("b", 5000 + wait));
  assert.equal(leader(), "b");

  // Na een potje telt de minuut pas als iedereen behalve de leider terug is:
  // anders trekt iemand de rest weg bij de boekjes, of zit alles vast op de leider.
  room.startGame(SILENT, 100_000);
  for (let phase = 0; phase < 3; phase++) {
    for (const id of ["a", "b", "c"]) room.submit(id, "x");
    t.mock.timers.tick(config.passMs);
  }
  assert.equal(room.status, "reveal");
  room.backToLobby("a", 200_000);
  assert.deepEqual(
    room.waitingPayload(200_000).scores.filter((s) => s.reading).map((s) => s.name),
    ["b", "c"],
  );
  assert.equal(room.waitingPayload(200_000).takeoverInMs, null);
  assert.ok(!room.takeLead("a", 200_000 + 2 * wait));
  room.backToLobby("c", 300_000);
  assert.equal(room.waitingPayload(310_000).takeoverInMs, wait - 10_000);
  assert.ok(room.takeLead("a", 300_000 + wait));
});

test("een room verloopt na lange stilte, of als iedereen weg is", () => {
  const { room } = lobby("a", "b");
  room.touch(0);
  assert.ok(!room.isExpired(config.roomTimeoutMs));
  assert.ok(room.isExpired(config.roomTimeoutMs + 1), "niemand deed iets");

  room.playerGone("a", 1000);
  assert.ok(!room.isExpired(1000 + config.emptyRoomMs), "b is er nog");
  room.playerGone("b", 2000);
  assert.ok(!room.isExpired(1999 + config.emptyRoomMs));
  assert.ok(room.isExpired(2000 + config.emptyRoomMs), "iedereen is weg");
  room.reconnect("b", "nieuw", "b", "a01", false, 3000);
  assert.ok(!room.isExpired(3000 + config.emptyRoomMs), "b is terug");
});

test("een room is stil als er een tijd niets gebeurt", () => {
  const { room } = lobby("a", "b");
  room.touch(1000);
  assert.ok(!room.isQuiet(1000 + config.emptyRoomMs));
  assert.ok(room.isQuiet(1001 + config.emptyRoomMs));
});

test("een lege wachtkamer blijft nog even bestaan, bijv. terwijl je de code deelt", () => {
  const { room } = lobby("a");
  room.touch(0);
  room.playerGone("a", 1000);
  room.dropGone(1000 + GRACE);
  assert.ok(room.isEmpty);
  assert.ok(!room.isExpired(999 + config.emptyRoomMs));
  assert.ok(room.isExpired(1000 + config.emptyRoomMs));
  room.addPlayer("b", "sock-b", "b", "a01", false, 50_000);
  assert.ok(room.isLeader("b"));
  assert.ok(!room.isExpired(1000 + config.emptyRoomMs));
});

test("de gekozen categorieën bepalen de woorden, per niveau", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { room } = lobby("a", "b", "c", "d");
  const on = () => room.waitingPayload().categories.filter((c) => c.on).map((c) => c.key);
  const all = on().length;
  assert.equal(all, room.waitingPayload().categories.length, "standaard doet alles mee");

  room.setCategories(["countries", "bestaat niet", "countries"]);
  assert.deepEqual(on(), ["countries"]);
  room.setDifficulty("geavanceerd");
  assert.ok(on().includes("sayings"), "het andere niveau heeft een eigen keuze");
  room.setDifficulty("eenvoudig");
  assert.deepEqual(on(), ["countries"]);

  const phases: PhasePayload[] = [];
  room.startGame({ ...SILENT, sendPhase: (_id, phase) => phases.push(phase) });
  assert.deepEqual(phases.map((p) => p.category), Array(4).fill("countries"));
  room.setCategories(["animals"]);
  assert.deepEqual(on(), ["countries"], "niet tijdens een potje");
  room.dispose();
});

test("niets gekozen betekent dat alles meedoet", () => {
  const { room } = lobby("a", "b");
  const off = () => room.waitingPayload().categories.filter((c) => !c.on).length;
  room.setCategories(["animals"]);
  assert.ok(off() > 0);
  room.setCategories([]);
  assert.equal(off(), 0);
  room.setCategories("animals" as never);
  assert.equal(off(), 0, "onzin van een client");
});
