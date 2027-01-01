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
  room.playerGone("b", 0);
  room.playerGone("c", 0);
  room.reconnect("c", "sock-c2", "c", "a01"); // op tijd terug: blijft
  assert.ok(room.getPlayer("b"), "tijdens het potje blijft de plek bestaan");

  room.resetToWaiting(config.lobbyGraceMs);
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

const SILENT: GameEmitter = { sendPhase: () => {}, sendPassing: () => {}, sendReveal: () => {} };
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
