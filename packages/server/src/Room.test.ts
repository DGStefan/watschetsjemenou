import assert from "node:assert/strict";
import { test } from "node:test";
import type { PhasePayload, RevealChain } from "@krabbelketen/shared";
import { config } from "./config";
import type { Shuffle } from "./Deck";
import type { GameEmitter } from "./Game";
import { Room } from "./Room";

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
  const emitter: GameEmitter = {
    sendPhase: (_socketId: string, _payload: PhasePayload) => {},
    sendPassing: () => {},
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
  const emitter: GameEmitter = {
    sendPhase: () => {},
    sendPassing: () => {},
    sendReveal: () => {},
  };
  const room = new Room("TEST");
  for (const id of ["a", "b", "c"]) room.addPlayer(id, `sock-${id}`, id, "a01");
  room.startGame(emitter);
  room.getPlayer("b")!.markGone();
  room.getPlayer("c")!.markGone();
  room.getPlayer("c")!.reconnect("sock-c2"); // op tijd terug: blijft
  assert.ok(room.getPlayer("b"), "tijdens het potje blijft de plek bestaan");

  room.resetToWaiting();
  assert.deepEqual(room.waitingPayload().players, ["a", "c"]);
});

test("samen door de boekjes bladeren", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const emitter: GameEmitter = {
    sendPhase: () => {},
    sendPassing: () => {},
    sendReveal: () => {},
  };
  const room = new Room("TEST");
  for (const id of ["a", "b"]) room.addPlayer(id, `sock-${id}`, id, "a01");
  assert.equal(room.turnPage(0, 1), false, "zonder onthulling valt er niets te bladeren");

  room.startGame(emitter);
  for (let phase = 0; phase < 2; phase++) {
    for (const id of ["a", "b"]) room.submit(id, "x");
    t.mock.timers.tick(config.passMs);
  }
  // 2 boekjes x (tekening + gok) = bladzijde 0 t/m 3, en 4 is het scorebord.
  assert.equal(room.currentReveal()?.page, 0);
  assert.equal(room.turnPage(0, 1), true);
  assert.equal(room.turnPage(0, 1), false, "een ander was net voor");
  assert.equal(room.turnPage(0, 2), false, "liep achter op de groep");
  assert.equal(room.currentReveal()?.page, 1, "wie terugkomt ziet dezelfde bladzijde");
  for (const wrong of [-1, 5, 1.5, NaN, "2" as unknown as number]) {
    assert.equal(room.turnPage(1, wrong), false);
  }
  assert.equal(room.turnPage(1, 0), true, "terugbladeren mag");

  // Gaat iemand alvast naar de lobby, dan bladeren de anderen gewoon door.
  room.resetToWaiting();
  assert.equal(room.turnPage(0, 4), true);
  assert.equal(room.turnPage(4, 0), false, "na het scorebord bladert ieder voor zich");

  room.startGame(emitter);
  assert.equal(room.turnPage(0, 1), false, "niet tijdens een potje");
  room.dispose();
});

test("reageren met een gezichtje op een bladzijde", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const emitter: GameEmitter = {
    sendPhase: () => {},
    sendPassing: () => {},
    sendReveal: () => {},
  };
  const room = new Room("TEST");
  for (const id of ["a", "b"]) room.addPlayer(id, `sock-${id}`, `naam-${id}`, "a01");
  assert.equal(room.react("a", "wow", 0, 0), null, "nog geen onthulling");

  room.startGame(emitter);
  for (let phase = 0; phase < 2; phase++) {
    for (const id of ["a", "b"]) room.submit(id, "x");
    t.mock.timers.tick(config.passMs);
  }
  const sent = { name: "naam-a", avatar: "a01", reaction: "wow", page: 1 };
  assert.deepEqual(room.react("a", "wow", 1, 1000), sent);
  assert.equal(room.react("a", "wow", 1, 3999), null, "binnen 3 seconden");
  assert.ok(room.react("b", "sick", 1, 1100), "een ander mag wel meteen");
  assert.ok(room.react("a", "puzzled", 1, 4000), "na 3 seconden weer wel");
  assert.equal(room.react("a", "<b>" as never, 1, 9000), null, "onbekende reactie");
  assert.equal(room.react("a", "wow", 4, 9000), null, "het scorebord heeft geen tekening");
  assert.equal(room.react("x", "wow", 1, 5000), null, "onbekende speler");
});
