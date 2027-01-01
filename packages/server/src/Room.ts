import type {
  Difficulty,
  Reaction,
  ReactionPayload,
  RevealPayload,
  ScoreRow,
  WaitingPayload,
} from "@krabbelketen/shared";
import { Player } from "./Player";
import { Game, type GameEmitter } from "./Game";
import { Deck, fisherYates, type Shuffle } from "./Deck";
import { dictionary } from "./Dictionary";
import { config } from "./config";

export type RoomStatus = "waiting" | "playing" | "reveal";

const REACTIONS: readonly Reaction[] = ["wow", "sick", "puzzled"];
/** Zo lang moet je wachten tussen twee reacties; tegen overspoelen. */
const REACTION_INTERVAL_MS = 3000;

/** Eén room: de spelers en (als er gespeeld wordt) het lopende potje. */
export class Room {
  status: RoomStatus = "waiting";
  private players: Player[] = [];
  private game: Game | null = null;
  // Lopend toernooi-totaal per speler-id, blijft staan zolang de lobby bestaat.
  private totals = new Map<string, number>();
  // Gedeelde moeilijkheid voor de hele lobby (blijft tussen potjes onthouden).
  private difficulty: Difficulty = "eenvoudig";
  // Eén "stapel" per niveau: zorgt dat een woord binnen deze lobby pas terugkomt
  // als de hele lijst van dat niveau een keer geweest is. Leeft alleen in het
  // geheugen van de room en verdwijnt bij het opruimen.
  private readonly decks = new Map<Difficulty, Deck>();
  // Laatste onthulling, bewaard zolang status "reveal" is, zodat een speler die
  // op dat scherm refresht het terugkrijgt.
  private lastReveal: RevealPayload | null = null;
  // Waar de groep is in de onthulling. Staat los van lastReveal: gaat iemand
  // alvast naar de lobby, dan bladeren de anderen gewoon samen verder.
  private page = 0;
  private readonly lastReactionAt = new Map<string, number>();
  private lastPage = 0; // het scorebord; 0 = er valt niets te bladeren
  // Tijdstip (epoch ms) van de laatste betekenisvolle actie; de opruimer sluit
  // rooms die te lang stil zijn.
  lastActivity = Date.now();

  constructor(
    public readonly code: string,
    private readonly shuffle: Shuffle = fisherYates,
  ) {}

  /** Markeer activiteit, zodat de room niet als inactief wordt opgeruimd. */
  touch(now: number): void {
    this.lastActivity = now;
  }

  setDifficulty(difficulty: Difficulty): void {
    if (this.status !== "waiting") return;
    this.difficulty = difficulty;
  }

  /** De stapel van een niveau; lui aangemaakt en daarna hergebruikt. */
  private deckFor(difficulty: Difficulty): Deck {
    let deck = this.decks.get(difficulty);
    if (!deck) {
      deck = new Deck(dictionary.poolFor(difficulty));
      this.decks.set(difficulty, deck);
    }
    return deck;
  }

  addPlayer(id: string, socketId: string, name: string, avatar: string): Player {
    const player = new Player(id, socketId, name, avatar);
    this.players.push(player);
    return player;
  }

  removePlayer(id: string): void {
    this.players = this.players.filter((p) => p.id !== id);
  }

  getPlayer(id: string): Player | undefined {
    return this.players.find((p) => p.id === id);
  }

  getPlayerBySocket(socketId: string): Player | undefined {
    return this.players.find((p) => p.socketId === socketId);
  }

  /** De bewaarde onthulling (alleen zinvol zolang status "reveal" is). */
  currentReveal(): RevealPayload | null {
    return this.lastReveal && { ...this.lastReveal, page: this.page };
  }

  /**
   * Sla voor iedereen de bladzijde om. Geeft false als dat niet kan, ook als de
   * groep niet meer op `from` is: zo slaan twee spelers die tegelijk tikken niets
   * over en trekt een trage verbinding niemand terug. Is het scorebord eenmaal
   * bereikt, dan bladert ieder verder voor zichzelf.
   */
  turnPage(from: number, to: number): boolean {
    if (from !== this.page || this.page === this.lastPage) return false;
    if (!Number.isInteger(to) || to < 0 || to > this.lastPage) return false;
    this.page = to;
    return true;
  }

  /**
   * Een reactie op een tekening in de onthulling. Geeft terug wat de anderen te
   * zien krijgen, of null als hij niet meetelt.
   */
  react(id: string, reaction: Reaction, page: number, now: number): ReactionPayload | null {
    const player = this.getPlayer(id);
    if (!player || !REACTIONS.includes(reaction)) return null;
    if (!Number.isInteger(page) || page < 0 || page >= this.lastPage) return null;
    if (now - (this.lastReactionAt.get(id) ?? -Infinity) < REACTION_INTERVAL_MS) return null;
    this.lastReactionAt.set(id, now);
    return { name: player.displayName, avatar: player.avatar, reaction, page };
  }

  get currentPage(): number {
    return this.page;
  }

  /** Stuur een terugkerende speler het scherm dat bij een lopend potje hoort. */
  resendStateTo(socketId: string): void {
    this.game?.resendStateTo(socketId);
  }

  /** Stop lopende timers (bij opruimen van de room). */
  dispose(): void {
    this.game?.stop();
  }

  get isEmpty(): boolean {
    return this.players.length === 0;
  }

  get canStart(): boolean {
    return this.players.length >= config.minPlayers;
  }

  waitingPayload(): WaitingPayload {
    return {
      players: this.players.map((p) => p.displayName),
      minPlayers: config.minPlayers,
      canStart: this.canStart,
      difficulty: this.difficulty,
      scores: this.players
        .map((p) => ({
          name: p.displayName,
          avatar: p.avatar,
          points: this.totals.get(p.id) ?? 0,
        }))
        .sort((a, b) => b.points - a.points),
    };
  }

  startGame(emitter: GameEmitter): void {
    if (this.status === "playing") return;
    this.removeGonePlayers();
    if (!this.canStart) return;
    this.status = "playing";
    this.lastReveal = null;
    this.page = this.lastPage = 0;
    // Snapshot van de huidige spelers; de Game houdt deze referenties vast. De
    // volgorde bepaalt wie aan wie doorgeeft, dus elk potje opnieuw schudden.
    // De lobby-volgorde (this.players) blijft ongewijzigd.
    const game = new Game(this.shuffle(this.players), emitter, (chains, roundScores) => {
      // Tel de ronde-punten op bij het lobby-totaal.
      for (const rs of roundScores) {
        this.totals.set(rs.id, (this.totals.get(rs.id) ?? 0) + rs.points);
      }
      const scores: ScoreRow[] = roundScores
        .map((rs) => ({
          name: rs.name,
          avatar: rs.avatar,
          points: this.totals.get(rs.id) ?? rs.points,
          roundPoints: rs.points,
          reasons: rs.reasons,
        }))
        .sort((a, b) => b.points - a.points);
      this.status = "reveal";
      this.lastPage = chains.reduce((sum, c) => sum + c.entries.length - 1, 0);
      this.lastReveal = { gameId: game.id, page: 0, chains, scores };
      emitter.sendReveal(this.lastReveal);
    });
    this.game = game;
    // Trek per speler een woord uit de stapel van het gekozen niveau.
    const words = this.deckFor(this.difficulty).draw(this.players.length);
    if (words.length < this.players.length) {
      console.warn(
        `[room ${this.code}] pool "${this.difficulty}" heeft te weinig woorden ` +
          `(${words.length}) voor ${this.players.length} spelers.`,
      );
    }
    this.game.start(words);
  }

  submit(id: string, value: string): void {
    this.game?.submit(id, value);
  }

  unsubmit(id: string): void {
    this.game?.unsubmit(id);
  }

  resetToWaiting(): void {
    this.game?.stop();
    this.game = null;
    this.status = "waiting";
    this.lastReveal = null;
    this.removeGonePlayers();
  }

  /**
   * Wie tijdens het vorige potje wegviel en niet terugkwam, speelt niet mee in
   * het volgende. Komt hij later terug, dan houdt hij zijn punten (`totals`).
   */
  private removeGonePlayers(): void {
    this.players = this.players.filter((p) => !p.isGone);
  }
}
