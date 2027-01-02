import type {
  EntryType,
  MatchResult,
  PhasePayload,
  PhaseType,
  PointAward,
  PointReason,
  Prompt,
  RevealChain,
  RevealEntry,
  RevealPayload,
} from "@krabbelketen/shared";
import { Player } from "./Player";
import { dictionary } from "./Dictionary";
import { bestMatch } from "./matching";
import { config } from "./config";

/**
 * Abstractie waarmee de Game naar buiten communiceert, zonder zelf iets van
 * Socket.IO te weten. Dat maakt de spel-logica los testbaar.
 */
export interface GameEmitter {
  sendPhase(socketId: string, payload: PhasePayload): void;
  sendPassing(message: string): void;
  sendReveal(payload: RevealPayload): void;
}

interface Entry {
  type: EntryType;
  value: string;
  by: Player | null;
}

interface Chain {
  owner: Player;
  entries: Entry[];
}

/** Invulling voor een speler die geen gok instuurde; telt nooit als goed. */
const NO_GUESS = "(niets)";

/** De punten die één speler in één potje verdiende. */
export interface RoundScore {
  id: string;
  name: string;
  avatar: string;
  points: number;
  reasons: Partial<Record<PointReason, number>>;
}

/**
 * De fase-motor van één potje.
 *
 * - Elke speler bezit één keten (zijn "boekje"), die begint met een geheim woord.
 * - In fase i werkt de speler op plek p aan keten (p - i) mod N.
 * - draw/guess wisselen af; na N fases (of config.maxPhases, als dat minder is)
 *   volgt de onthulling.
 */
export class Game {
  // Begint bij de starttijd, zodat een id na een herstart niet opnieuw voorkomt:
  // de client bewaart tekeningen per gameId.
  private static lastId = Date.now();
  readonly id = ++Game.lastId;
  private chains: Chain[] = [];
  private phase = -1;
  private accepting = false;
  private readonly submissions = new Map<string, string>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  // Momentopname van de lopende fase, zodat we een terugkerende speler exact
  // hetzelfde scherm opnieuw kunnen sturen.
  private currentType: PhaseType | null = null;
  private currentEndsAt = 0;
  private currentPassingMessage: string | null = null;

  constructor(
    private readonly players: Player[],
    private readonly emitter: GameEmitter,
    // Wordt aangeroepen als het potje klaar is; de Room telt de punten
    // op bij het lobby-totaal en stuurt de onthulling.
    private readonly onComplete: (
      chains: RevealChain[],
      roundScores: RoundScore[],
    ) => void,
  ) {}

  /**
   * Start het potje met de woorden die de Room uit het lobby-deck heeft
   * getrokken (één per speler; `words[i]` hoort bij `players[i]`).
   */
  start(words: string[]): void {
    this.chains = this.players.map((owner, i) => ({
      owner,
      entries: [{ type: "word", value: words[i], by: null }],
    }));
    this.phase = -1;
    this.nextPhase();
  }

  /** Inzending van een speler verwerken; opnieuw insturen vervangt de vorige. */
  submit(playerId: string, value: string): void {
    if (!this.accepting) return;
    this.submissions.set(playerId, value);
    if (this.submissions.size >= this.players.length) this.endPhase();
  }

  /** Inzending intrekken; kan alleen zolang de fase nog loopt. */
  unsubmit(playerId: string): void {
    if (!this.accepting) return;
    this.submissions.delete(playerId);
  }

  /** Lopende timers stoppen (bij afbreken / nieuw potje). */
  stop(): void {
    this.clearTimer();
    this.accepting = false;
  }

  // ---- interne stappen ----

  /** Het aantal fases: elk boekje langs iedereen, tot een maximum. */
  private get total(): number {
    return Math.min(this.players.length, config.maxPhases);
  }

  private nextPhase(): void {
    this.phase += 1;
    const i = this.phase;

    if (i >= this.total) {
      this.reveal();
      return;
    }

    this.submissions.clear();
    this.accepting = true;
    const type = Game.schedule(i, this.total);
    const seconds =
      type === "relay"
        ? config.relaySeconds
        : type === "draw"
          ? config.drawSeconds
          : config.guessSeconds;
    this.currentType = type;
    this.currentEndsAt = Date.now() + seconds * 1000;
    this.currentPassingMessage = null;

    this.players.forEach((player, p) => {
      this.emitter.sendPhase(player.socketId, this.phaseFor(p, type));
    });

    this.clearTimer();
    this.timer = setTimeout(() => this.endPhase(), seconds * 1000 + config.graceMs);
  }

  private endPhase(): void {
    if (!this.accepting) return;
    this.accepting = false;
    this.clearTimer();

    const i = this.phase;
    const n = this.players.length;
    const type = Game.schedule(i, this.total);

    // Een relay-fase legt niets vast; de woorden schuiven alleen door.
    if (type !== "relay") {
      this.players.forEach((player, p) => {
        const chainIndex = Game.mod(p - i, n);
        let value = this.submissions.get(player.id);
        if (value === undefined || value === "") {
          value = type === "draw" ? "" : NO_GUESS;
        }
        this.chains[chainIndex].entries.push({
          type: type === "draw" ? "drawing" : "guess",
          value,
          by: player,
        });
      });
    }

    const message =
      type === "relay"
        ? "Woorden worden doorgegeven…"
        : type === "draw"
          ? "Tekeningen worden doorgegeven…"
          : "Antwoorden worden doorgegeven…";
    this.currentType = null;
    this.currentPassingMessage = message;
    this.emitter.sendPassing(message);
    this.timer = setTimeout(() => this.nextPhase(), config.passMs);
  }

  private reveal(): void {
    // Punten per speler-id (zodat de Room ze over potjes heen kan optellen).
    const reasonsById = new Map<string, RoundScore["reasons"]>();
    for (const player of this.players) reasonsById.set(player.id, {});
    // Geef punten en noteer bij de gok (`awards`) wie ze waarvoor kreeg.
    const add = (
      awards: PointAward[],
      player: Player | null,
      points: number,
      reason: PointReason,
    ) => {
      const reasons = player && reasonsById.get(player.id);
      if (!reasons) return;
      reasons[reason] = (reasons[reason] ?? 0) + points;
      awards.push({
        name: player.displayName,
        avatar: player.avatar,
        points,
        reason,
      });
    };

    const isGood = (r: MatchResult) => r === "exact" || r === "close";
    const compare = (guess: string, targets: string[]): MatchResult =>
      guess === NO_GUESS
        ? "wrong"
        : bestMatch(guess, targets, (word) => dictionary.aliasesFor(word));

    const chains: RevealChain[] = this.chains.map((chain) => {
      const entries = chain.entries;
      const seed = entries[0];

      const out: RevealEntry[] = entries.map((entry, k) => {
        let match: MatchResult | undefined;
        const awards: PointAward[] = [];
        if (entry.type === "guess") {
          // Een gok hoort bij de tekening ervoor (k-1), die op zijn beurt
          // gemaakt is van het woord daarvoor (k-2). Is de keten onderweg
          // afgedwaald, dan telt het oorspronkelijke startwoord ook als goed.
          const source = entries[k - 2];
          const drawer = entries[k - 1]?.by ?? null;
          if (source) {
            match = compare(entry.value, [source.value, seed.value]);
            if (isGood(match)) {
              add(awards, entry.by, config.points.correctGuessGuesser, "guessed");
              // De tekenaar verdient alleen iets als zíjn woord geraden is,
              // of als dat woord zelf al op het startwoord neerkwam (mummy).
              const drawnWordGuessed =
                isGood(compare(entry.value, [source.value])) ||
                isGood(compare(source.value, [seed.value]));
              if (drawnWordGuessed) {
                add(awards, drawer, config.points.correctGuessDrawer, "drawn");
              }
            }
          }
        }
        return {
          type: entry.type,
          value: entry.value === NO_GUESS ? "" : entry.value,
          by: entry.by ? entry.by.displayName : null,
          avatar: entry.by ? entry.by.avatar : null,
          match,
          awards: entry.type === "guess" ? awards : undefined,
        };
      });

      // Heeft het beginwoord de hele keten overleefd? Vergelijk de laatste
      // gok met het startwoord -> bonus voor de eigenaar van het boekje.
      const last = entries.length - 1;
      const lastAwards = out[last].awards;
      if (lastAwards && isGood(compare(entries[last].value, [seed.value]))) {
        add(lastAwards, chain.owner, config.points.wordSurvived, "survived");
      }

      return {
        owner: chain.owner.displayName,
        avatar: chain.owner.avatar,
        entries: out,
      };
    });

    const roundScores: RoundScore[] = this.players.map((player) => {
      const reasons = reasonsById.get(player.id) ?? {};
      return {
        id: player.id,
        name: player.displayName,
        avatar: player.avatar,
        points: Object.values(reasons).reduce((sum, n) => sum + n, 0),
        reasons,
      };
    });

    this.onComplete(chains, roundScores);
  }

  /**
   * Stuur een terugkerende speler (op zijn nieuwe socket) opnieuw het scherm dat
   * bij de huidige stand hoort: de lopende fase, of het doorgeef-tussenscherm.
   */
  resendStateTo(socketId: string): void {
    const p = this.players.findIndex((pl) => pl.socketId === socketId);
    if (p < 0) return;
    if (this.accepting && this.currentType) {
      this.emitter.sendPhase(
        this.players[p].socketId,
        this.phaseFor(p, this.currentType),
      );
    } else if (this.currentPassingMessage) {
      this.emitter.sendPassing(this.currentPassingMessage);
    }
  }

  /** Bouw het fase-scherm voor de speler op plek p in de huidige fase. */
  private phaseFor(p: number, type: PhaseType): PhasePayload {
    const n = this.players.length;
    const chainIndex = Game.mod(p - this.phase, n);
    const last = this.lastEntry(chainIndex);
    const prompt: Prompt =
      last.type === "drawing"
        ? { kind: "image", dataUrl: last.value }
        : { kind: "word", text: last.value };
    // Alleen de eerste tekenfase toont de categorie: dat is de enige tekenfase
    // waarin de prompt nog het originele startwoord is (last.type === "word").
    // Latere tekenfases tekenen een gok en de relay-/raadfases krijgen niets.
    const category =
      type === "draw" && last.type === "word"
        ? dictionary.categoryFor(last.value)
        : undefined;
    return {
      gameId: this.id,
      index: this.phase,
      total: this.total,
      type,
      remainingMs: Math.max(0, this.currentEndsAt - Date.now()),
      prompt,
      category,
      submission: this.submissions.get(this.players[p].id),
    };
  }

  private lastEntry(chainIndex: number): Entry {
    const entries = this.chains[chainIndex].entries;
    return entries[entries.length - 1];
  }

  private clearTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  /**
   * Welke soort fase is fase i van in totaal n fases?
   * Bij een oneven aantal is fase 0 een 'relay' (kijk & geef je woord
   * door). Daardoor schuift alles één plek op en eindigt het potje altijd op
   * een raad-fase. Bij een even aantal begint het meteen met tekenen.
   */
  private static schedule(i: number, n: number): PhaseType {
    const hasRelay = n % 2 === 1;
    if (hasRelay && i === 0) return "relay";
    const k = hasRelay ? i - 1 : i;
    return k % 2 === 0 ? "draw" : "guess";
  }

  /** Modulo die ook bij negatieve getallen positief blijft. */
  private static mod(a: number, n: number): number {
    return ((a % n) + n) % n;
  }
}
