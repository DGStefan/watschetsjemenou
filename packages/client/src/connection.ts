import type { Difficulty, PhasePayload, Reaction } from "@krabbelketen/shared";
import { get } from "svelte/store";
import { socket } from "./socket";
import { game } from "./stores";
import { invitedRoom } from "./invite";
import {
  clientId,
  saveSession,
  loadSession,
  clearSession,
  markSeen,
  wasAway,
  type LastSession,
} from "./identity";

// Onthoud de laatste join, zodat we na een (her)verbinding automatisch opnieuw
// joinen. Bij een verse paginalading (na een refresh) komt dit uit localStorage,
// zodat de speler meteen terugkeert in zijn potje in plaats van in de lobby.
let lastJoin: LastSession | null = loadSession();

// Geopend met een uitnodiging voor een andere room: die gaat voor.
if (invitedRoom && lastJoin?.room.trim().toUpperCase() !== invitedRoom) {
  lastJoin = null;
  clearSession();
}

// Pas na "joined" weet de server bij welke room deze verbinding hoort; wat je
// eerder stuurt gaat verloren.
let joined = false;

// Waarmee je nu probeert mee te doen; telt pas als de server je toelaat. Zolang
// het antwoord er niet is, telt een volgende tik niet: anders begin je twee spellen.
let pending: Omit<LastSession, "room"> | null = null;

function requestJoin(
  name: string,
  avatar: string,
  how: { room: string; mustExist?: boolean } | { room: ""; create: true },
): void {
  if (pending) return;
  pending = { name, avatar };
  game.update((s) => ({ ...s, info: "", unknownRoom: undefined }));
  socket.emit("join", { name, avatar, clientId: clientId(), ...how });
}

// Het laatste antwoord in de huidige fase (null = ingetrokken). Na een
// herverbinding sturen we dit opnieuw, want het kan onderweg verloren zijn.
let phaseKey = "";
let answer: { value: string | null } | null = null;

function sendAnswer(): void {
  if (!joined || !answer) return;
  if (answer.value === null) socket.emit("unsubmit");
  else socket.emit("submit", { value: answer.value });
}

function setAnswer(value: string | null): void {
  answer = { value };
  sendAnswer();
}

/** Een resterende tijd van de server als tijdstip op de klok van dit apparaat. */
const localTime = (ms: number | null) => (ms === null ? null : Date.now() + ms);

/** Uniek per fase, ook over potjes heen. */
export const keyOf = (phase: PhasePayload) => `${phase.gameId}:${phase.index}`;

// Houd bij tot wanneer je er was. Een toestel dat uit de slaapstand komt denkt
// eerst nog dat het verbonden is; die lange stilte telt dus als weg.
setInterval(() => {
  if (joined && !wasAway()) markSeen();
}, 20_000);

socket.on("disconnect", () => {
  joined = false;
  pending = null;
});

socket.on("connect", () => {
  if (lastJoin) {
    const reading = get(game).screen === "reveal";
    socket.emit("join", { ...lastJoin, clientId: clientId(), reading, resume: wasAway() });
  }
});

// Koppel de inkomende server-events aan de store.
socket.on("joined", ({ room, nr }) => {
  joined = true;
  markSeen();
  if (pending) {
    // Bewaar de sessie, zodat een refresh automatisch terugkeert in dit potje.
    lastJoin = { ...pending, room };
    saveSession(lastJoin);
    pending = null;
  }
  game.update((s) => ({
    ...s,
    room,
    me: nr,
    // Bij een herverbinding blijft het huidige scherm staan, anders ben je kwijt
    // wat je aan het tekenen was. De server stuurt hierna de actuele stand.
    screen: s.screen === "lobby" ? "waiting" : s.screen,
    info: "",
  }));
});
socket.on("waiting", (waiting) =>
  game.update((s) => ({
    ...s,
    waiting: {
      ...waiting,
      takeoverAt: localTime(waiting.takeoverInMs),
      startAt: localTime(waiting.startInMs),
    },
    // Blijf rustig op het onthullingsscherm tot je zélf naar de lobby gaat —
    // ook als iemand anders al terug is of de moeilijkheid wijzigt.
    screen: s.screen === "reveal" ? "reveal" : "waiting",
  })),
);
socket.on("phase", (phase) => {
  if (keyOf(phase) === phaseKey) {
    sendAnswer();
  } else {
    phaseKey = keyOf(phase);
    answer = null;
  }
  const endsAt = Date.now() + phase.remainingMs;
  game.update((s) => ({ ...s, screen: "phase", phase: { ...phase, endsAt } }));
});
socket.on("passing", (passing) =>
  game.update((s) => ({ ...s, screen: "passing", passing })),
);
socket.on("reveal", (reveal) =>
  // De afteller van het vorige potje is voorbij.
  game.update((s) => ({
    ...s,
    screen: "reveal",
    reveal,
    waiting: s.waiting && { ...s.waiting, startAt: null },
  })),
);
socket.on("page", (page) =>
  game.update((s) => (s.reveal ? { ...s, reveal: { ...s.reveal, ...page } } : s)),
);
socket.on("reaction", (given) =>
  game.update((s) => {
    if (!s.reveal) return s;
    const others = s.reveal.reactions.filter((r) => r.nr !== given.nr || r.page !== given.page);
    return { ...s, reveal: { ...s.reveal, reactions: [...others, given] } };
  }),
);
socket.on("turner", (turner) =>
  game.update((s) => (s.reveal ? { ...s, reveal: { ...s.reveal, turner } } : s)),
);
socket.on("closed", ({ reason, room }) => {
  pending = null;
  if (reason === "unknown") {
    game.update((s) => ({ ...s, unknownRoom: room }));
    return;
  }
  toStart(
    reason === "idle"
      ? "De room is gesloten omdat het lang stil was. Begin gerust opnieuw!"
      : "Je vorige spel is afgelopen. Begin gerust opnieuw!",
  );
});
socket.on("info", (info) => {
  pending = null;
  game.update((s) => ({
    ...s,
    info,
    // Niet (meer) toegelaten tot de room: terug naar het beginscherm, waar de
    // melding staat, in plaats van achterblijven op een oud scherm.
    screen: joined ? s.screen : "lobby",
  }));
});

/** Terug naar een schoon beginscherm; een refresh keert dan niet meer terug. */
function toStart(info = ""): void {
  joined = false;
  lastJoin = null;
  clearSession();
  game.set({ screen: "lobby", room: "", info });
}

/** De acties die de client naar de server stuurt. */
export const actions = {
  /** Nieuw spel; de server kiest een code die nog vrij is. */
  create: (name: string, avatar: string) => requestJoin(name, avatar, { room: "", create: true }),
  /** Meedoen met een code; met `mustExist` alleen als die room er al is. */
  join: (name: string, avatar: string, room: string, mustExist = false) =>
    requestJoin(name, avatar, { room, mustExist }),
  setDifficulty: (difficulty: Difficulty) =>
    socket.emit("setDifficulty", { difficulty }),
  setCategories: (categories: string[]) => socket.emit("setCategories", { categories }),
  start: () => socket.emit("start"),
  cancelStart: () => socket.emit("cancelStart"),
  extendStart: () => socket.emit("extendStart"),
  makeLeader: (nr: number) => socket.emit("makeLeader", { nr }),
  takeLead: () => socket.emit("takeLead"),
  submit: (value: string) => setAnswer(value),
  // Toch nog verder tekenen of raden: trek je inzending weer in.
  unsubmit: () => setAnswer(null),
  // Versnel of pauzeer de onthulling voor de hele groep.
  nextPage: (from: number) => socket.emit("nextPage", { from }),
  pause: (paused: boolean) => socket.emit("pause", { paused }),
  react: (reaction: Reaction, page: number) => socket.emit("react", { reaction, page }),
  // Alleen jíj gaat terug naar de lobby; de anderen blijven op de onthulling.
  backToLobby: () => {
    socket.emit("newgame");
    game.update((s) => ({ ...s, screen: "waiting" }));
  },
  // De room bewust verlaten: vertel het de server, wis de opgeslagen sessie (zodat
  // een refresh niet opnieuw joint) en ga terug naar het beginscherm.
  leave: () => {
    socket.emit("leave");
    toStart();
  },
};
