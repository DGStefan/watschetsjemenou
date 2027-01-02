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
  NextPagePayload,
  PagePayload,
  PassingPayload,
  PausePayload,
  RevealPayload,
  StartPayload,
  CategoriesPayload,
  SubmitPayload,
  Turner,
} from "./types";

// StartPayload wordt nu gebruikt om de (gedeelde) moeilijkheid te zetten.

/** Events die de server naar de client stuurt. */
export interface ServerToClientEvents {
  joined: (payload: JoinedPayload) => void;
  waiting: (payload: WaitingPayload) => void;
  phase: (payload: PhasePayload) => void;
  passing: (payload: PassingPayload) => void;
  reveal: (payload: RevealPayload) => void;
  // Andere bladzijde in de onthulling, of gepauzeerd.
  page: (payload: PagePayload) => void;
  // Wie de onthulling mag versnellen of pauzeren.
  turner: (payload: Turner | null) => void;
  // Iemand reageerde op een tekening; vervangt een eerdere reactie van die speler.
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
  // Kies welke woordcategorieën van dit niveau meedoen; alleen de leider.
  setCategories: (payload: CategoriesPayload) => void;
  // Start het potje; zit er nog iemand in de boekjes, dan begint een afteller.
  // Alleen de leider, net als het stoppen daarvan.
  start: () => void;
  cancelStart: () => void;
  // Eén keer wat extra tijd voor wie nog in de boekjes zit.
  extendStart: () => void;
  // Geef de leiding door; alleen de leider.
  makeLeader: (payload: MakeLeaderPayload) => void;
  // Neem de leiding over als de leider te lang niets doet.
  takeLead: () => void;
  submit: (payload: SubmitPayload) => void;
  // Trek je inzending in zolang de fase nog loopt (toch verder tekenen/raden).
  unsubmit: () => void;
  // Versnel of pauzeer de onthulling voor de hele groep; alleen de `turner`.
  nextPage: (payload: NextPagePayload) => void;
  pause: (payload: PausePayload) => void;
  react: (payload: ReactPayload) => void;
  newgame: () => void;
  // Verlaat de huidige room bewust (terug naar het beginscherm).
  leave: () => void;
}
