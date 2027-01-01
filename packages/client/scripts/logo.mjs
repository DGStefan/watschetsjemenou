// Tekent Krabbel, het poppetje van het logo: public/logo/krabbel.svg en het
// app-icoon public/icons/icon.svg. Draai in packages/client: node scripts/logo.mjs
// (De png-iconen en public/voorbeeld.png zijn schermafdrukken hiervan.)
import { writeFileSync } from "node:fs";

const INK = "#1f2d4d";
const round = (v) => Number(v.toFixed(1));

/** Vloeiend pad langs een formule, voor t van `from` tot `to`. */
function curve(from, to, step, point) {
  const p = [];
  for (let t = from; t < to; t += step) p.push(point(t));
  p.push(point(to));
  let d = `M${round(p[0][0])} ${round(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    d += `Q${round(p[i][0])} ${round(p[i][1])} ${round((p[i][0] + p[i + 1][0]) / 2)} ${round((p[i][1] + p[i + 1][1]) / 2)}`;
  }
  return `${d}L${round(p.at(-1)[0])} ${round(p.at(-1)[1])}`;
}

/** Het haar: één lijn die in schakels krult, telkens over zichzelf heen. */
function hair() {
  const [start, end, step] = [2.5, 16.2, 0.5];
  const at = (t) => [57 + 5.1 * t - 15.5 * Math.sin(t), 41 - 18 * Math.cos(t) + 0.16 * (t - 9.4) ** 2];
  let out = "";
  for (let t = start; t < end - 0.01; t += step) {
    const stop = Math.min(end, t + step);
    const cap = t === start || stop === end ? "round" : "butt";
    out +=
      `<path d="${curve(Math.max(start, t - 0.12), stop, 0.1, at)}" stroke="${INK}" stroke-width="15" stroke-linecap="${cap}"/>` +
      `<path d="${curve(Math.max(start, t - 0.5), stop, 0.1, at)}" stroke="#ffd84d" stroke-width="6.5" stroke-linecap="${cap}"/>`;
  }
  return out;
}

/** Het lijf: eerst een rondje dat (net) sluit, daarna gekras erbinnen. */
const outline = curve(0, 2.5, 0.03, (turn) => {
  const a = turn * 2 * Math.PI + 2.4;
  const r = 57 - 5.5 * Math.max(0, turn - 0.85) - 1.2 * Math.sin(turn * 11) - Math.cos(turn * 17);
  return [101 + r * 1.03 * Math.cos(a) + Math.max(0, turn - 1) * 2, 115 + r * 0.96 * Math.sin(a)];
});
const line = (d, width) => `<path d="${d}" stroke="${INK}" stroke-width="${width}"/>`;
const eye = (x, y, r, dx, dy) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="6"/>` +
  `<circle cx="${x + dx}" cy="${y + dy}" r="${round(r * 0.43)}" fill="${INK}"/>`;

const legs = line("M80 164c-1 8-1 13-2 20-4 2-9 3-14 3M121 164c2 7 3 13 5 20 5 1 9 1 14 0", 7.5);
const body =
  `<path d="M44 118C41 84 66 60 101 60c34 0 58 23 57 56-2 33-25 54-58 54-31 0-52-20-56-52z" fill="#ff7a59"/>` +
  line(outline, 4.5) +
  line("M119 153l14-10M127 154l12-10", 3.5) +
  eye(80, 105, 17, 4, 3) +
  eye(121, 99, 23, -6, -5) +
  line("M78 137c11 13 32 12 43-3", 6.5) +
  line("M74 138c2-1 5-2 7-4", 4.5);

const group = (content, place = "") =>
  `<g ${place}fill="none" stroke-linecap="round" stroke-linejoin="round">${content}</g>`;
const svg = (viewBox, content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${viewBox.split(" ")[2]}" height="${viewBox.split(" ")[3]}">${content}</svg>\n`;
const save = (file, content) => writeFileSync(new URL(`../public/${file}`, import.meta.url), content);

save("logo/krabbel.svg", svg("30 12 140 180", group(legs + body + hair())));
save(
  "icons/icon.svg",
  svg(
    "0 0 512 512",
    `<defs><clipPath id="tile"><rect x="14" y="14" width="484" height="484" rx="108"/></clipPath></defs>` +
      `<rect x="14" y="14" width="484" height="484" rx="108" fill="#6c5ce7"/>` +
      `<g clip-path="url(#tile)">${group(legs + body + hair(), 'transform="translate(-24 0) scale(2.8)" ')}</g>` +
      `<rect x="14" y="14" width="484" height="484" rx="108" fill="none" stroke="${INK}" stroke-width="20"/>`,
  ),
);
