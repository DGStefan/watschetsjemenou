// Datatypes die client én server delen. Eén bron van waarheid.

// "relay" = korte doorgeefronde bij een oneven aantal spelers: je ziet je
// eigen woord en geeft het door (zonder zelf te tekenen).
export type PhaseType = "draw" | "guess" | "relay";

/** Moeilijkheidsgraad: bepaalt uit welke woordenlijst er getrokken wordt. */
export type Difficulty = "eenvoudig" | "geavanceerd";

/**
 * Taal van de woordenlijsten. Nu alleen Nederlands; de datastructuur
 * (data/<taal>/<niveau>/<categorie>.json) is al voorbereid op meer talen.
 */
export type Language = "nl";

export interface StartPayload {
  difficulty: Difficulty;
}

/** Een woordcategorie waaruit de leider kan kiezen; zie ook categories.ts. */
export interface CategoryOption {
  key: string;
  words: number; // zoveel woorden heeft hij
  on: boolean; // doet mee
}

export interface CategoriesPayload {
  categories: string[]; // de sleutels die meedoen; leeg = alles
}

/** Wat een speler aan het begin van een fase te zien krijgt. */
export type Prompt =
  | { kind: "word"; text: string } // teken dit woord
  | { kind: "image"; dataUrl: string }; // raad deze tekening

export interface PhasePayload {
  gameId: number; // onderscheidt fases van verschillende potjes
  index: number; // 0-based fasenummer
  total: number; // totaal aantal fases (= aantal spelers, tot een maximum)
  type: PhaseType;
  // Resterende tijd in plaats van een eindtijdstip: de klok van een apparaat kan
  // afwijken van die van de server.
  remainingMs: number;
  prompt: Prompt;
  // Categorie (ruwe sleutel, bijv. "food-drink") van het startwoord. Alleen
  // gezet in de eerste tekenfase, als hint voor wie het woord niet kent.
  category?: string;
  // Wat deze speler in deze fase al heeft ingestuurd; alleen gezet als hij
  // (opnieuw) verbindt nadat hij al klaar was.
  submission?: string;
}

export interface PlayerScore {
  name: string;
  avatar: string; // id van de gekozen avatar, bijv. "a03"
  points: number;
}

export interface ClosedPayload {
  // "idle" = gesloten omdat het te lang stil was; "over" = de room waar je naar
  // terug wilde is weg of stil.
  // "unknown" = de ingetypte spelcode (`room`) bestaat niet.
  reason: "idle" | "over" | "unknown";
  room?: string;
}

export interface MakeLeaderPayload {
  nr: number;
}

/** Een speler in de wachtkamer. */
export interface LobbyPlayer extends PlayerScore {
  // Volgnummer in deze room. Nooit de clientId: daarmee kun je iemands plek innemen.
  nr: number;
  away: boolean; // verbinding weg; komt misschien zo terug
  reading: boolean; // bladert nog door de boekjes van het vorige potje
  extended: boolean; // vroeg al eens om extra kijktijd
}

export interface WaitingPayload {
  players: string[];
  minPlayers: number;
  canStart: boolean;
  difficulty: Difficulty; // de gedeelde keuze voor de hele lobby
  categories: CategoryOption[]; // van dit niveau
  scores: LobbyPlayer[]; // lopend toernooi-totaal, hoog naar laag
  leader: number | null; // `nr` van wie het spel start en instelt
  // Zo lang nog tot een ander de leiding mag overnemen; null = nu niet aan de orde.
  takeoverInMs: number | null;
  // Afteller tot het potje begint, als er nog iemand in de boekjes zit; null = uit.
  startInMs: number | null;
}

export interface PassingPayload {
  message: string;
}

export type EntryType = "word" | "drawing" | "guess";

/** Uitkomst van het vergelijken van een gok met het bedoelde woord. */
export type MatchResult = "exact" | "close" | "wrong";

/**
 * Waarvoor je punten krijgt: goed geraden, je tekening is goed geraden, of je
 * startwoord klopt nog aan het eind.
 */
export type PointReason = "guessed" | "drawn" | "survived";

export interface PointAward {
  name: string;
  avatar: string;
  points: number;
  reason: PointReason;
}

export interface RevealEntry {
  type: EntryType;
  value: string; // woord, of data-URL bij een tekening; leeg = niets ingestuurd
  by: string | null; // naam van de speler (null bij het startwoord)
  avatar: string | null;
  match?: MatchResult; // alleen bij een gok: hoe goed die was
  awards?: PointAward[]; // alleen bij een gok: wie er punten mee verdiende
}

export interface RevealChain {
  owner: string;
  avatar: string;
  entries: RevealEntry[];
}

export interface ScoreRow {
  name: string;
  avatar: string;
  points: number; // totaal over de hele lobby
  roundPoints: number; // punten in de laatste ronde (de "+X")
  reasons: Partial<Record<PointReason, number>>; // waar roundPoints uit bestaat
}

export interface RevealPayload extends PagePayload {
  gameId: number;
  turner: Turner | null;
  reactions: ReactionPayload[]; // hooguit één per speler per tekening
  chains: RevealChain[];
  scores: ScoreRow[];
}

/** Waar de groep is in de onthulling; de server bladert vanzelf verder. */
export interface PagePayload {
  // De bladzijde waar de groep is. Elk boekje telt één bladzijde per tekening en
  // per gok (het startwoord staat bij de eerste tekening); de laatste bladzijde,
  // na alle boekjes, is het scorebord.
  page: number;
  paused: boolean;
  nextInMs: number | null; // zo lang nog tot de volgende; null = op pauze of klaar
}

/** Wie de onthulling mag versnellen of pauzeren. */
export interface Turner {
  nr: number;
  name: string;
}

export interface NextPagePayload {
  from: number; // de bladzijde die je zag; klopt die niet meer, dan telt het niet
}

export interface PausePayload {
  paused: boolean;
}

/** Een gezichtje waarmee je in de onthulling op een tekening reageert. */
export type Reaction = "wow" | "sick" | "puzzled";

export interface ReactPayload {
  reaction: Reaction;
  page: number; // de bladzijde van de tekening waarop je reageert
}

/** Wat de anderen van een reactie zien: ook van wie hij komt. */
export interface ReactionPayload extends ReactPayload {
  nr: number;
  name: string;
  avatar: string;
}

export interface JoinedPayload {
  room: string;
  name: string;
  nr: number; // wie jij bent in WaitingPayload
}

export interface JoinPayload {
  name: string;
  room: string;
  avatar: string; // id van de gekozen avatar
  // Stabiele, zelf-gegenereerde client-identiteit (uit localStorage). Overleeft
  // een refresh en laat de server een terugkerende speler herkennen.
  clientId: string;
  create?: boolean; // nieuw spel: de server kiest een vrije code (`room` telt niet)
  mustExist?: boolean; // zelf ingetypte code: geen nieuwe room maken als hij niet bestaat
  resume?: boolean; // lang weggeweest: alleen terug als er nog gespeeld wordt
  reading?: boolean; // herverbonden terwijl je nog in de boekjes bladerde
}

export interface SubmitPayload {
  value: string;
}
