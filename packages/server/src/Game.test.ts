import assert from "node:assert/strict";
import { test } from "node:test";
import type { PhasePayload, RevealChain, ScoreRow } from "@krabbelketen/shared";
import { Game, type GameEmitter } from "./Game";
import { Player } from "./Player";

/** Emitter die de fase-payloads per socket onthoudt, voor assertions. */
class CapturingEmitter implements GameEmitter {
  readonly phases = new Map<string, PhasePayload>();
  sendPhase(socketId: string, payload: PhasePayload): void {
    this.phases.set(socketId, payload);
  }
  sendPassing(_message: string): void {}
  sendReveal(_chains: RevealChain[], _scores: ScoreRow[]): void {}
}

function makePlayers(n: number): Player[] {
  return Array.from(
    { length: n },
    (_, i) => new Player(`id${i}`, `sock${i}`, `speler${i}`, "a01"),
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
