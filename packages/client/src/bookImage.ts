import type { MatchResult, RevealChain, RevealEntry } from "@krabbelketen/shared";
import { avatarUrl } from "./avatars";
import { LOGO_FONT, MASCOT, NAME } from "./brand";
import { icons, type IconName } from "./icons";

// Tekent een boekje als één plaatje, als een klein stripverhaal: per tekening een
// vak (opdracht, tekening, gok) en tot slot wat er van het startwoord werd. Dit
// gebeurt op het toestel zelf; er gaat niets naar een server.

const WIDTH = 1080;
const MARGIN = 44;
const GAP = 32;
const HEADER = 76;
const CELL_W = (WIDTH - 2 * MARGIN - GAP) / 2;
const CELL_H = 676;
const PAD = 20;
const INNER_W = CELL_W - 2 * PAD;
const BAR_H = 104;
const FOOTER = 78;

const INK = "#1f2d4d";
const MUTED = "#51607d";
const YELLOW = "#ffd84d";
const PURPLE = "#6c5ce7";
const MATCH_COLORS: Record<MatchResult, string> = {
  exact: "#b9dd8f",
  close: "#ffe08a",
  wrong: "#ffb9ad",
};

type Ctx = CanvasRenderingContext2D;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Plaatje laden mislukt"));
    image.src = src;
  });
}

const loadAvatar = (id: string | null) => loadImage(avatarUrl(id ?? ""));

const loadIcon = (name: IconName) =>
  loadImage(
    "data:image/svg+xml," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`,
      ),
  );

function setFont(ctx: Ctx, size: number, weight = 800) {
  ctx.font = `${weight} ${size}px ${getComputedStyle(document.body).fontFamily}`;
}

/** Zet het font zo groot als past; past het dan nog niet, dan kort het de tekst in. */
function fit(ctx: Ctx, text: string, size: number, maxWidth: number, weight = 800): string {
  setFont(ctx, size, weight);
  const scale = Math.max(0.6, Math.min(1, maxWidth / ctx.measureText(text).width));
  setFont(ctx, Math.floor(size * scale), weight);
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = [...text];
  while (chars.length > 1 && ctx.measureText(`${chars.join("")}…`).width > maxWidth) chars.pop();
  return `${chars.join("").trimEnd()}…`;
}

/**
 * Zet een woord of gok neer met `y` als midden. Een lange gok komt op twee regels
 * in plaats van afgekapt: daar zit vaak de grap. Geeft de breedte terug.
 */
function drawWord(ctx: Ctx, text: string, x: number, y: number, size: number, maxWidth: number): number {
  setFont(ctx, size);
  const spaces = [...text.matchAll(/ /g)].map((m) => m.index!);
  let lines = [text];
  if (spaces.length && ctx.measureText(text).width > maxWidth * 1.25) {
    const half = text.length / 2;
    const split = spaces.reduce((a, b) => (Math.abs(b - half) < Math.abs(a - half) ? b : a));
    lines = [text.slice(0, split), text.slice(split + 1)];
    size *= 0.68;
  }
  const widths = lines.map((line, i) => {
    const fitted = fit(ctx, line, size, maxWidth);
    ctx.fillText(fitted, x, y + (i - (lines.length - 1) / 2) * size * 1.02);
    return ctx.measureText(fitted).width;
  });
  return Math.max(...widths);
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, line = 4) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (!line) return;
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function card(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string) {
  box(ctx, x + 8, y + 8, w, h, 30, INK, 5);
  box(ctx, x, y, w, h, 30, fill, 5);
}

/** Het woord waarmee het boekje eindigde, of null als het startwoord overleefde. */
function endWord(chain: RevealChain): string | null {
  const last = chain.entries[chain.entries.length - 1];
  const survived =
    last.awards?.some((award) => award.reason === "survived") ||
    last.value.trim().toLowerCase() === chain.entries[0].value.trim().toLowerCase();
  return survived ? null : last.value || "niets";
}

async function drawCell(
  ctx: Ctx,
  x: number,
  y: number,
  nr: number,
  task: RevealEntry,
  drawing: RevealEntry,
  guess: RevealEntry,
) {
  const left = x + PAD;
  const middle = x + CELL_W / 2;
  card(ctx, x, y, CELL_W, CELL_H, "#fff");

  box(ctx, left, y + PAD, INNER_W, 56, 18, YELLOW);
  ctx.fillStyle = MUTED;
  ctx.textAlign = "left";
  setFont(ctx, 26);
  ctx.fillText(String(nr), left + 18, y + PAD + 29);
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  drawWord(ctx, task.value || "(niets ingevuld)", middle, y + PAD + 29, 34, INNER_W - 100);

  if (drawing.value) {
    ctx.drawImage(await loadImage(drawing.value), left, y + 82, INNER_W, INNER_W);
  } else {
    ctx.fillStyle = MUTED;
    setFont(ctx, 28, 600);
    ctx.fillText("Geen tekening ingestuurd", middle, y + 82 + INNER_W / 2);
  }

  const by = fit(ctx, `getekend door ${drawing.by}`, 24, INNER_W - 60, 500);
  const byWidth = ctx.measureText(by).width + 44;
  ctx.fillStyle = MUTED;
  ctx.textAlign = "left";
  ctx.fillText(by, middle - byWidth / 2 + 44, y + 532);
  ctx.drawImage(await loadAvatar(drawing.avatar), middle - byWidth / 2, y + 515, 34, 34);

  const top = y + CELL_H - PAD - 92;
  box(ctx, left, top, INNER_W, 92, 18, "#efeafe");
  ctx.drawImage(await loadAvatar(guess.avatar), left + 16, top + 18, 56, 56);
  const textWidth = INNER_W - 88 - 76;
  ctx.fillStyle = MUTED;
  const who = `${guess.by} ${guess.value ? "raadde" : "vulde niets in"}`;
  ctx.fillText(fit(ctx, who, 22, textWidth, 500), left + 88, top + (guess.value ? 24 : 46));
  ctx.fillStyle = INK;
  if (guess.value) drawWord(ctx, guess.value, left + 88, top + 60, 34, textWidth);
  if (guess.match) {
    box(ctx, left + INNER_W - 70, top + 19, 54, 54, 27, MATCH_COLORS[guess.match]);
    ctx.drawImage(await loadIcon(guess.match), left + INNER_W - 58, top + 31, 30, 30);
  }
}

/** Het slot: een heel vak bij een oneven aantal tekeningen, anders een balk. */
function drawEnding(ctx: Ctx, x: number, y: number, start: string, end: string | null, wide: boolean) {
  const parts: [string, boolean, string][] = end
    ? [
        ["Het begon als", false, "#fff"],
        [start, true, "#fff"],
        ["en werd", false, "#fff"],
        [end, true, YELLOW],
      ]
    : [
        ["Het begon én eindigde als", false, "#fff"],
        [start, true, YELLOW],
      ];

  if (!wide) {
    card(ctx, x, y, CELL_W, CELL_H, PURPLE);
    ctx.textAlign = "center";
    const heights = parts.map(([, big]) => (big ? 78 : 56));
    let at = y + (CELL_H - heights.reduce((a, b) => a + b, 0)) / 2;
    parts.forEach(([text, big, color], i) => {
      ctx.fillStyle = color;
      const middle = x + CELL_W / 2;
      if (big) drawWord(ctx, text, middle, at + heights[i] / 2, 62, INNER_W);
      else ctx.fillText(fit(ctx, text, 32, INNER_W, 500), middle, at + heights[i] / 2);
      at += heights[i];
    });
    return;
  }

  const width = WIDTH - 2 * MARGIN;
  card(ctx, x, y, width, BAR_H, PURPLE);
  ctx.textAlign = "left";
  const gap = 18;
  const small = parts.filter(([, big]) => !big);
  const words = parts.length - small.length;
  setFont(ctx, 30, 500);
  const taken = small.reduce((sum, [text]) => sum + ctx.measureText(text).width, 0);
  const room = (width - 2 * PAD - taken - gap * (parts.length - 1)) / words;
  // Eerst ver buiten beeld tekenen om de breedte te weten, dan pas gecentreerd.
  const draw = (at: number) => {
    for (const [text, big, color] of parts) {
      ctx.fillStyle = color;
      if (big) at += drawWord(ctx, text, at, y + BAR_H / 2, 44, room);
      else {
        setFont(ctx, 30, 500);
        ctx.fillText(text, at, y + BAR_H / 2);
        at += ctx.measureText(text).width;
      }
      at += gap;
    }
    return at - gap;
  };
  const total = draw(WIDTH * 2) - WIDTH * 2;
  draw(x + (width - total) / 2);
}

async function drawHeader(ctx: Ctx, chain: RevealChain) {
  const middle = MARGIN + HEADER / 2;
  ctx.textAlign = "left";
  // Lukt het lettertype niet, dan tekent het canvas gewoon met een ander.
  const logoFont = `600 38px ${LOGO_FONT}`;
  await document.fonts.load(logoFont).catch(() => {});
  ctx.font = `${logoFont}, sans-serif`;
  const first = ctx.measureText(NAME[0]).width;
  const second = ctx.measureText(NAME[1]).width;
  const name = WIDTH - MARGIN - first - second - 24;
  box(ctx, name + first + 4, middle - 25, second + 18, 48, 12, YELLOW, 0);
  ctx.fillStyle = INK;
  ctx.fillText(NAME[0], name, middle);
  ctx.fillText(NAME[1], name + first + 13, middle);
  const logo = name - 64;
  ctx.drawImage(await loadImage(MASCOT), logo, middle - 36, 56, 72);

  ctx.drawImage(await loadAvatar(chain.avatar), MARGIN, MARGIN, HEADER, HEADER);
  const left = MARGIN + HEADER + 18;
  ctx.fillText(fit(ctx, `Boekje van ${chain.owner}`, 44, logo - left - 30), left, middle - 14);
  const date = new Date().toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
  ctx.fillStyle = MUTED;
  setFont(ctx, 26, 500);
  ctx.fillText(date, left, middle + 25);
}

/** Het hele boekje als PNG-bestand, met onderaan het adres van het spel. */
export async function bookImage(chain: RevealChain): Promise<File> {
  const { entries } = chain;
  const count = Math.floor((entries.length - 1) / 2);
  const wide = count % 2 === 0;
  const rows = Math.ceil(count / 2);
  const top = MARGIN + HEADER + GAP;
  const gridBottom = top + rows * (CELL_H + GAP) + (wide ? BAR_H + GAP : 0);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = gridBottom + FOOTER - 10;
  const ctx = canvas.getContext("2d")!;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#bfe1ff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await drawHeader(ctx, chain);
  const cellX = (i: number) => MARGIN + (i % 2) * (CELL_W + GAP);
  const cellY = (i: number) => top + Math.floor(i / 2) * (CELL_H + GAP);
  for (let i = 0; i < count; i++) {
    const at = i * 2;
    await drawCell(ctx, cellX(i), cellY(i), i + 1, entries[at], entries[at + 1], entries[at + 2]);
  }
  drawEnding(ctx, cellX(count), cellY(count), entries[0].value, endWord(chain), wide);

  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.fillText(fit(ctx, `Speel mee op ${location.host}`, 28, WIDTH - 2 * MARGIN, 700), WIDTH / 2, gridBottom + 22);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Plaatje maken mislukt");
  return new File([blob], `krabbelketen-boekje-${slug(chain.owner)}.png`, { type: "image/png" });
}

const slug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "speler";
