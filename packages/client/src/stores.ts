import { writable } from "svelte/store";
import type {
  PassingPayload,
  PhasePayload,
  RevealPayload,
  WaitingPayload,
} from "@krabbelketen/shared";

export type Screen = "lobby" | "waiting" | "phase" | "passing" | "reveal";

/** Een fase met de eindtijd omgerekend naar de klok van dit apparaat. */
export type ActivePhase = PhasePayload & { endsAt: number };

/** De wachtkamer, met de momenten omgerekend naar de klok van dit apparaat. */
export type Lobby = WaitingPayload & { takeoverAt: number | null; startAt: number | null };

export interface GameState {
  screen: Screen;
  room: string;
  info: string;
  unknownRoom?: string; // ingetypte spelcode die niet bestaat
  me?: number; // wie jij bent in `waiting` (nr)
  waiting?: Lobby;
  phase?: ActivePhase;
  passing?: PassingPayload;
  reveal?: RevealPayload;
}

/** De volledige client-state in één store; componenten lezen hieruit. */
export const game = writable<GameState>({
  screen: "lobby",
  room: "",
  info: "",
});
