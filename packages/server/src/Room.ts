import type {
  Difficulty,
  PagePayload,
  Reaction,
  ReactionPayload,
  RevealPayload,
  ScoreRow,
  Turner,
  WaitingPayload,
} from "@krabbelketen/shared";
import { Player } from "./Player";
import { Game, type GameEmitter } from "./Game";
import { Deck, fisherYates, type Shuffle } from "./Deck";
import { dictionary } from "./Dictionary";
import { config } from "./config";

/** Wat een room naar buiten stuurt. */
export interface RoomEmitter extends GameEmitter {
  sendPage(payload: PagePayload): void;
}

export type RoomStatus = "waiting" | "playing" | "reveal";

const REACTIONS: readonly Reaction[] = ["wow", "sick", "puzzled"];
/** Zo lang moet je wachten om je reactie op een tekening te veranderen; tegen overspoelen. */
const REACTION_INTERVAL_MS = 3000;

/** Eén room: de spelers en (als er gespeeld wordt) het lopende potje. */
export class Room {
  status: RoomStatus = "waiting";
  private players: Player[] = []; // op volgorde van binnenkomst
  private nextNr = 1;
  // De leider start het potje en kiest de woorden.
  private leader: Player | null = null;
  // Sinds wanneer de rest op de leider wacht (zie settle); null = nu niet.
  private waitingSince: number | null = null;
  private game: Game | null = null;
  // Lopend toernooi-totaal per speler-id, blijft staan zolang de lobby bestaat.
  private totals = new Map<string, number>();
  // Gedeelde moeilijkheid voor de hele lobby (blijft tussen potjes onthouden).
  private difficulty: Difficulty = "eenvoudig";
  // Eén "stapel" per niveau: zorgt dat een woord binnen deze lobby pas terugkomt
  // als de hele lijst van dat niveau een keer geweest is. Leeft alleen in het
  // geheugen van de room en verdwijnt bij het opruimen.
  private readonly decks = new Map<Difficulty, Deck>();
  // De categorieën die meedoen, per niveau; ontbreekt een niveau, dan alles.
  private readonly chosen = new Map<Difficulty, Set<string>>();
  // Laatste onthulling, bewaard zolang status "reveal" is, zodat een speler die
  // op dat scherm refresht het terugkrijgt.
  private lastReveal: Omit<RevealPayload, keyof PagePayload | "turner" | "reactions"> | null = null;
  // Waar de groep is in de onthulling. Staat los van lastReveal: gaat iemand
  // alvast naar de lobby, dan kijken de anderen gewoon samen verder.
  private page = 0;
  private paused = false;
  private pageTimer: ReturnType<typeof setTimeout> | undefined;
  private nextPageAt: number | null = null;
  // Afteller tot het potje begint, als er nog iemand in de boekjes zit.
  private startTimer: ReturnType<typeof setTimeout> | undefined;
  private startAt: number | null = null;
  private emitter: RoomEmitter | null = null;
  private reactions: ReactionPayload[] = [];
  private readonly lastReactionAt = new Map<string, number>(); // per speler en tekening
  private lastPage = 0; // het scorebord; 0 = er valt niets te bladeren
  private emptySince: number | null = null; // sinds wanneer er niemand verbonden is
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

  /** Al een tijdje niets gebeurd; wie nu pas terugkomt, is beter af met een nieuw spel. */
  isQuiet(now: number): boolean {
    return now - this.lastActivity > config.emptyRoomMs;
  }

  /** Klaar om op te ruimen: te lang stil, of al even helemaal verlaten. */
  isExpired(now: number): boolean {
    return (
      now - this.lastActivity > config.roomTimeoutMs ||
      (this.emptySince !== null && now - this.emptySince >= config.emptyRoomMs)
    );
  }

  setDifficulty(difficulty: Difficulty, now = Date.now()): void {
    if (this.status !== "waiting") return;
    this.difficulty = difficulty;
    this.waitingSince = null; // de leider is er duidelijk nog
    this.settle(now);
  }

  /** Kies welke categorieën van dit niveau meedoen; niets gekozen = alles. */
  setCategories(keys: string[], now = Date.now()): void {
    if (this.status !== "waiting" || !Array.isArray(keys)) return;
    const all = dictionary.categoriesOf(this.difficulty);
    const on = all.filter(({ key }) => keys.includes(key));
    if (on.length === 0 || on.length === all.length) this.chosen.delete(this.difficulty);
    else this.chosen.set(this.difficulty, new Set(on.map(({ key }) => key)));
    this.waitingSince = null; // de leider is er duidelijk nog
    this.settle(now);
  }

  private isOn(category: string): boolean {
    return this.chosen.get(this.difficulty)?.has(category) ?? true;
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

  addPlayer(
    id: string,
    socketId: string,
    name: string,
    avatar: string,
    reading = false,
    now = Date.now(),
  ): Player {
    const player = new Player(id, this.nextNr++, socketId, name, avatar);
    player.reading = reading;
    this.players.push(player);
    this.settle(now);
    return player;
  }

  /** Een bekende speler is terug op een nieuwe verbinding. */
  reconnect(
    id: string,
    socketId: string,
    name: string,
    avatar: string,
    reading = false,
    now = Date.now(),
  ): void {
    const player = this.getPlayer(id);
    if (!player) return;
    player.reconnect(socketId);
    player.name = name;
    player.avatar = avatar;
    player.reading = reading || this.status === "reveal";
    this.settle(now);
  }

  removePlayer(id: string, now = Date.now()): void {
    this.players = this.players.filter((p) => p.id !== id);
    this.settle(now);
  }

  /** De verbinding is weg; de plek blijft nog even vrij (zie dropGone). */
  playerGone(id: string, now = Date.now()): void {
    this.getPlayer(id)?.markGone(now);
    this.settle(now);
  }

  /**
   * Haal uit de wachtkamer wie te lang weg is. Tijdens een potje en de onthulling
   * blijft de plek bestaan, want de ketens moeten kloppen. Komt iemand later
   * terug, dan houdt hij zijn punten (`totals`).
   */
  dropGone(now = Date.now()): void {
    if (this.status === "waiting") {
      this.players = this.players.filter((p) => !p.isGoneFor(config.lobbyGraceMs, now));
    }
    this.settle(now);
  }

  isLeader(id: string): boolean {
    return this.leader?.id === id;
  }

  /** De leider geeft de leiding door aan een speler die er is. */
  makeLeader(id: string, nr: number, now = Date.now()): boolean {
    const next = this.players.find((p) => p.nr === nr);
    if (!this.isLeader(id) || !next || next.isGone) return false;
    this.setLeader(next, now);
    return true;
  }

  /** Neem de leiding over van een leider die te lang niet start. */
  takeLead(id: string, now = Date.now()): boolean {
    const player = this.getPlayer(id);
    const left = this.takeoverIn(now);
    // Kleine marge: de klok van de speler loopt niet precies gelijk op.
    if (!player || this.isLeader(id) || player.reading || left === null || left > 500) return false;
    this.setLeader(player, now);
    return true;
  }

  private setLeader(player: Player | null, now: number): void {
    this.leader = player;
    this.waitingSince = null;
    this.settle(now);
  }

  private takeoverIn(now: number): number | null {
    if (this.waitingSince === null) return null;
    return Math.max(0, this.waitingSince + config.takeoverMs - now);
  }

  /**
   * Houd de leiding bij na elke verandering in de room. Is de leider vertrokken
   * of te lang weg, dan neemt de langst aanwezige het over. En de klok voor
   * overnemen loopt zodra iedereen behalve de leider klaar is om te spelen.
   */
  private settle(now: number): void {
    const empty = this.players.every((p) => p.isGone);
    this.emptySince = empty ? (this.emptySince ?? now) : null;

    const { leader } = this;
    const lost =
      !leader || !this.players.includes(leader) || leader.isGoneFor(config.lobbyGraceMs, now);
    if (lost) {
      const next = this.players.find((p) => !p.isGone) ?? this.players[0] ?? null;
      if (next !== leader) return this.setLeader(next, now);
    }
    const ready =
      this.status === "waiting" &&
      this.canStart &&
      this.players.every((p) => p === leader || p.isGone || !p.reading);
    this.waitingSince = ready ? (this.waitingSince ?? now) : null;
    // Is iedereen uit de boekjes, dan hoeft niemand meer op de afteller te wachten.
    if (this.startAt !== null && !this.players.some((p) => p.reading)) this.finishCountdown(now);
  }

  getPlayer(id: string): Player | undefined {
    return this.players.find((p) => p.id === id);
  }

  getPlayerBySocket(socketId: string): Player | undefined {
    return this.players.find((p) => p.socketId === socketId);
  }

  /** De bewaarde onthulling (alleen zinvol zolang status "reveal" is). */
  currentReveal(): RevealPayload | null {
    if (!this.lastReveal) return null;
    const { turner, reactions } = this;
    return { ...this.lastReveal, ...this.pagePayload(), turner, reactions };
  }

  /**
   * Wie de onthulling mag versnellen of pauzeren: de leider, of als die er niet
   * (meer) bij is de langst aanwezige die nog kijkt.
   */
  get turner(): Turner | null {
    if (this.lastPage === 0) return null;
    const watching = this.players.filter((p) => p.reading && !p.isGone);
    const player = watching.find((p) => p === this.leader) ?? watching[0];
    return player ? { nr: player.nr, name: player.name } : null;
  }

  private isTurner(id: string): boolean {
    const nr = this.getPlayer(id)?.nr;
    return nr !== undefined && nr === this.turner?.nr;
  }

  /**
   * Nu al naar de volgende bladzijde, voor iedereen. Geeft false als dat niet kan,
   * ook als de groep niet meer op `from` is: zo slaat een dubbele tik niets over.
   * Na het scorebord bladert ieder voor zichzelf.
   */
  nextPage(id: string, from: number): boolean {
    if (from !== this.page || this.page === this.lastPage || !this.isTurner(id)) return false;
    this.showPage(this.page + 1);
    return true;
  }

  pause(id: string, paused: boolean): boolean {
    if (this.page === this.lastPage || !this.isTurner(id)) return false;
    this.paused = paused;
    this.showPage(this.page);
    return true;
  }

  /** Toon een bladzijde en zet de klok voor de volgende. */
  private showPage(page: number): void {
    this.setPage(page);
    this.emitter?.sendPage(this.pagePayload());
  }

  private setPage(page: number): void {
    clearTimeout(this.pageTimer);
    this.page = page;
    this.nextPageAt = null;
    if (page === this.lastPage || this.paused) return;
    // Tekening en gok wisselen elkaar af, te beginnen met een tekening.
    // Elk boekje telt evenveel bladzijden.
    const perBook = this.lastPage / (this.lastReveal?.chains.length ?? 1);
    const bookDone = (page + 1) % perBook === 0;
    const ms =
      page % 2 === 0
        ? config.guessAfterMs
        : bookDone
          ? config.nextBookMs
          : config.nextDrawingMs;
    this.nextPageAt = Date.now() + ms;
    this.pageTimer = setTimeout(() => this.showPage(page + 1), ms);
  }

  pagePayload(): PagePayload {
    return {
      page: this.page,
      paused: this.paused,
      nextInMs: this.nextPageAt === null ? null : Math.max(0, this.nextPageAt - Date.now()),
    };
  }

  /**
   * Een reactie op een tekening in de onthulling; je nieuwste telt. Geeft terug wat
   * de anderen te zien krijgen, of null als hij niet meetelt.
   */
  react(id: string, reaction: Reaction, page: number, now: number): ReactionPayload | null {
    const player = this.getPlayer(id);
    if (!player || !REACTIONS.includes(reaction)) return null;
    // Alleen op een tekening (de even bladzijden) die al geweest is.
    if (!(page >= 0 && page <= this.page && page < this.lastPage && page % 2 === 0)) return null;
    const key = `${id}:${page}`;
    if (now - (this.lastReactionAt.get(key) ?? -Infinity) < REACTION_INTERVAL_MS) return null;
    this.lastReactionAt.set(key, now);
    const { nr, name, avatar } = player;
    const given = { nr, name, avatar, reaction, page };
    this.reactions = [...this.reactions.filter((r) => r.nr !== nr || r.page !== page), given];
    return given;
  }

  /** Stuur een terugkerende speler het scherm dat bij een lopend potje hoort. */
  resendStateTo(socketId: string): void {
    this.game?.resendStateTo(socketId);
  }

  /** Stop lopende timers (bij opruimen van de room). */
  dispose(): void {
    this.game?.stop();
    clearTimeout(this.pageTimer);
    this.stopCountdown();
  }

  get isEmpty(): boolean {
    return this.players.length === 0;
  }

  get canStart(): boolean {
    return this.players.filter((p) => !p.isGone).length >= config.minPlayers;
  }

  waitingPayload(now = Date.now()): WaitingPayload {
    return {
      players: this.players.map((p) => p.displayName),
      minPlayers: config.minPlayers,
      canStart: this.canStart,
      difficulty: this.difficulty,
      categories: dictionary
        .categoriesOf(this.difficulty)
        .map((category) => ({ ...category, on: this.isOn(category.key) })),
      leader: this.leader?.nr ?? null,
      takeoverInMs: this.takeoverIn(now),
      startInMs: this.startAt === null ? null : Math.max(0, this.startAt - now),
      scores: this.players
        .map((p) => ({
          nr: p.nr,
          name: p.name,
          away: p.isGone,
          reading: p.reading,
          extended: p.extended,
          avatar: p.avatar,
          points: this.totals.get(p.id) ?? 0,
        }))
        .sort((a, b) => b.points - a.points),
    };
  }

  /**
   * De leider wil beginnen. Zit er nog iemand in de boekjes, dan begint er een
   * afteller, zodat die nog even kan kijken of iets kan opslaan.
   */
  requestStart(id: string, emitter: RoomEmitter, now = Date.now()): void {
    if (!this.isLeader(id) || !this.canStart || this.startAt !== null) return;
    this.emitter = emitter;
    if (this.players.some((p) => p.reading && p.id !== id)) this.countDown(config.startDelayMs, now);
    else this.startGame(emitter, now);
  }

  /** Nog even kijken: één keer per speler komt er tijd bij. */
  extendStart(id: string, now = Date.now()): boolean {
    const player = this.getPlayer(id);
    if (this.startAt === null || !player?.reading || player.extended) return false;
    player.extended = true;
    this.countDown(this.startAt - now + config.startExtraMs, now);
    return true;
  }

  cancelStart(id: string): boolean {
    if (this.startAt === null || !this.isLeader(id)) return false;
    this.stopCountdown();
    return true;
  }

  private countDown(ms: number, now: number): void {
    clearTimeout(this.startTimer);
    this.startAt = now + ms;
    this.startTimer = setTimeout(() => this.finishCountdown(), ms);
  }

  private stopCountdown(): void {
    clearTimeout(this.startTimer);
    this.startAt = null;
  }

  private finishCountdown(now = Date.now()): void {
    this.stopCountdown();
    if (this.emitter) this.startGame(this.emitter, now);
  }

  startGame(emitter: RoomEmitter, now = Date.now()): void {
    if (this.status === "playing" || !this.canStart) return;
    this.emitter = emitter;
    this.stopCountdown();
    clearTimeout(this.pageTimer);
    this.nextPageAt = null;
    this.players = this.players.filter((p) => !p.isGone);
    for (const player of this.players) player.reading = false;
    this.status = "playing";
    this.settle(now);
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
      for (const player of this.players) {
        player.reading = true;
        player.extended = false;
      }
      this.lastPage = chains.reduce((sum, c) => sum + c.entries.length - 1, 0);
      this.lastReveal = { gameId: game.id, chains, scores };
      this.paused = false;
      this.setPage(0);
      this.reactions = [];
      this.lastReactionAt.clear();
      emitter.sendReveal(this.currentReveal()!);
    });
    this.game = game;
    // Trek per speler een woord uit de stapel van het gekozen niveau.
    const words = this.deckFor(this.difficulty).draw(this.players.length, (word) =>
      this.isOn(dictionary.categoryFor(word) ?? ""),
    );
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

  /** Deze speler is klaar met de boekjes; wie nog leest, blijft daar. */
  backToLobby(id: string, now = Date.now()): void {
    const player = this.getPlayer(id);
    if (player) player.reading = false;
    this.resetToWaiting(now);
  }

  resetToWaiting(now = Date.now()): void {
    this.game?.stop();
    this.game = null;
    this.status = "waiting";
    this.lastReveal = null;
    this.dropGone(now);
  }
}
