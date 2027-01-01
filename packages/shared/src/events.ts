// De socket-"contracten": welke events er over en weer gaan, met welke payload.
// Door deze interfaces aan Socket.IO mee te geven worden emit/on volledig getypt.

import type {
  ClosedPayload,
  JoinPayload,
  JoinedPayload,
  MakeLeaderPayload,
  WaitingPayload,
  PhasePayload,
  ReactPayload,
  ReactionPayload,
  PagePayload,
  PassingPayload,
  RevealPayload,
  StartPayload,
  SubmitPayload,
  TurnPagePayload,
} from "./types";

// StartPayload wordt nu gebruikt om de (gedeelde) moeilijkheid te zetten.

/** Events die de server naar de client stuurt. */
export interface ServerToClientEvents {
  joined: (payload: JoinedPayload) => void;
  waiting: (payload: WaitingPayload) => void;
  phase: (payload: PhasePayload) => void;
  passing: (payload: PassingPayload) => void;
  reveal: (payload: RevealPayload) => void;
  // Iemand sloeg een bladzijde om in de onthulling.
  page: (payload: PagePayload) => void;
  // Iemand reageerde op een tekening; vluchtig, wordt niet bewaard.
  reaction: (payload: ReactionPayload) => void;
  // De room bestaat niet (meer); terug naar het beginscherm.
  closed: (payload: ClosedPayload) => void;
  info: (message: string) => void;
}

/** Events die de client naar de server stuurt. */
export interface ClientToServerEvents {
  join: (payload: JoinPayload) => void;
  // Kies de (gedeelde) moeilijkheid voor de hele lobby; alleen de leider.
  setDifficulty: (payload: StartPayload) => void;
  start: () => void; // alleen de leider
  // Geef de leiding door; alleen de leider.
  makeLeader: (payload: MakeLeaderPayload) => void;
  // Neem de leiding over als de leider te lang niets doet.
  takeLead: () => void;
  submit: (payload: SubmitPayload) => void;
  // Trek je inzending in zolang de fase nog loopt (toch verder tekenen/raden).
  unsubmit: () => void;
  // Sla voor iedereen de bladzijde om in de onthulling.
  turnPage: (payload: TurnPagePayload) => void;
  react: (payload: ReactPayload) => void;
  newgame: () => void;
  // Verlaat de huidige room bewust (terug naar het beginscherm).
  leave: () => void;
}
