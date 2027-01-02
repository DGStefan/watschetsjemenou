// Laat bots meespelen, om een potje alleen te kunnen testen. Begin zelf een spel
// en draai daarna in de hoofdmap:
//   npm run bots -- ABCDE        drie bots in room ABCDE
//   npm run bots -- ABCDE 7      zeven bots
//   npm run bots -- ABCDE 3 http://localhost:4040
// Stoppen met ctrl+c; de bots verlaten dan de room.
import { io } from "socket.io-client";

const [room, count = "3", url = "http://localhost:3100"] = process.argv.slice(2);
if (!room) {
  console.log("Geef de spelcode mee, bijvoorbeeld: npm run bots -- ABCDE 3");
  process.exit(1);
}

const BOTS = [
  ["Bot Fien", "m03"], ["Bot Koos", "d17"], ["Bot Annemarie", "m11"], ["Bot Bo", "d18"],
  ["Bot Sjaak", "m08"], ["Bot Pip", "a04"], ["Bot Truus", "d09"], ["Bot Max", "d23"],
  ["Bot Loes", "m15"], ["Bot Gijs", "d05"], ["Bot Roos", "a07"],
];
const COLORS = ["#222222", "#8b5a2b", "#e5342b", "#ff8c1a", "#3aa83f", "#2456d6", "#8a3fd1", "#ff7ab8"];
const GUESSES = ["een aardappel", "boze wolk", "fiets", "opa", "spaghetti", "een vis met haast", "kapotte paraplu", "raket", "weet ik veel", "de buurman", "kaas", "een hele lange uitleg van niks"];

const random = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const pause = (min, max) => new Promise((done) => setTimeout(done, random(min, max) * 1000));

// ---- tekenen ----------------------------------------------------------------

const ring = (x, y, r, turns = 1) =>
  Array.from({ length: Math.round(16 * turns) + 1 }, (_, i) => {
    const angle = (i / 16) * 2 * Math.PI;
    return [x + r * Math.cos(angle) + random(-9, 9), y + r * Math.sin(angle) + random(-9, 9)];
  });
/** Steeds een ander tekeningetje: een lijst lijnen op een vel van 800 bij 800. */
const DOODLES = [
  // gezicht
  () => [ring(400, 400, 240), ring(310, 330, 30), ring(490, 320, 44), [[290, 500], [400, random(430, 620)], [520, 490]], [[250, 200], [230, 90]], [[400, 165], [410, 50]], [[540, 200], [590, 100]]],
  // huis
  () => [[[180, 380], [180, 690], [620, 700], [610, 380]], [[130, 390], [400, 140], [670, 390], [130, 390]], [[350, 690], [350, 520], [450, 520], [455, 695]], ring(530, 480, 45), ring(680, 120, 60)],
  // vis
  () => [ring(360, 400, 190), [[540, 400], [700, 270], [690, 540], [540, 400]], ring(270, 350, 24), [[200, 470], [260, 500], [320, 470]]],
  // poppetje
  () => [ring(400, 200, 95), [[400, 300], [410, 540]], [[240, random(300, 480)], [405, 390], [570, random(300, 480)]], [[280, 720], [410, 540], [540, 720]], [[360, 225], [400, 250], [445, 220]]],
  // gekras
  () => [ring(400, 400, random(120, 260), 2.5), Array.from({ length: 14 }, () => [random(120, 680), random(120, 680)])],
  // bloem
  () => [ring(400, 270, 60), ...[0, 1, 2, 3, 4].map((i) => ring(400 + 120 * Math.cos(i * 1.257), 270 + 120 * Math.sin(i * 1.257), 58)), [[400, 400], [380, 560], [410, 730]], [[395, 620], [280, 560], [390, 650]]],
];

function drawing() {
  const lines = pick(DOODLES)().map((points) => {
    const path = points.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join(" ");
    return `<polyline points="${path}" stroke="${pick(COLORS)}" stroke-width="${pick([8, 18, 18, 30])}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" fill="none" stroke-linecap="round" stroke-linejoin="round">${lines.join("")}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

// ---- meespelen --------------------------------------------------------------

// Wat de bots tekenden, zodat een andere bot het soms goed raadt.
const drawn = new Map();

function play([name, avatar], index) {
  const socket = io(url, { transports: ["websocket"] });
  const clientId = `bot-${index}-${process.pid}`;
  let moment = 0; // telt op bij elke nieuwe stap; een oud plan vervalt dan
  let reveal = null;

  const later = async (min, max, action) => {
    const mine = ++moment;
    await pause(min, max);
    if (mine === moment) action();
  };

  async function look(page) {
    const last = reveal.chains.length * (reveal.chains[0].entries.length - 1);
    if (page === last) {
      // De een is snel klaar, de ander blijft hangen: zo zie je ook de afteller.
      later(3 + index * 6, 6 + index * 8, () => socket.emit("newgame"));
    } else if (Math.random() < 0.4) {
      await pause(0.5, 2.5);
      const reaction = pick(["wow", "sick", "puzzled"]);
      socket.emit("react", { reaction, page: page - (page % 2) });
    }
  }

  socket.on("connect", () => socket.emit("join", { name, avatar, clientId, room, mustExist: true }));
  socket.on("joined", () => console.log(`${name} doet mee`));
  socket.on("connect_error", () => console.log(`${name}: geen verbinding met ${url}`));
  socket.on("info", (text) => console.log(`${name}: ${text}`));
  socket.on("closed", () => {
    console.log(`${name}: room ${room} bestaat niet (meer)`);
    socket.close();
  });
  socket.on("phase", ({ type, prompt, submission }) => {
    if (submission !== undefined) return;
    if (type === "draw") {
      later(2, 7, () => {
        const value = Math.random() < 0.05 ? "" : drawing();
        if (value) drawn.set(value, prompt.text);
        socket.emit("submit", { value });
      });
    } else if (type === "guess") {
      const known = prompt.kind === "image" && drawn.get(prompt.dataUrl);
      later(2, 6, () => socket.emit("submit", { value: known && Math.random() < 0.5 ? known : pick(GUESSES) }));
    } else {
      later(1, 3, () => socket.emit("submit", { value: "" }));
    }
  });
  socket.on("reveal", (payload) => {
    reveal = payload;
    drawn.clear();
    look(payload.page);
  });
  socket.on("page", ({ page, paused }) => {
    if (reveal && !paused) look(page);
  });
  return socket;
}

const sockets = BOTS.slice(0, Math.max(1, Number(count) || 3)).map(play);
process.on("SIGINT", () => {
  for (const socket of sockets) socket.emit("leave");
  setTimeout(() => process.exit(0), 200);
});
