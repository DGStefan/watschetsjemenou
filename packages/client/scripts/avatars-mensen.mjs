// Tekent de avatarset "Mensen" (public/avatars/m01.svg enz.) uit losse onderdelen.
// Iemand toevoegen of aanpassen: wijzig de lijst PEOPLE en draai in packages/client
//   node scripts/avatars-mensen.mjs
// Een nieuwe avatar hoort ook in src/avatars.ts.
//
// Iedereen kijkt schuin naar rechts (of gespiegeld naar links). Volgorde van achter
// naar voor: achterhaar, hals, kleding, hoofd, haar, baard, oor, gezicht. Het oor ligt
// over het haar heen, zodat haar en baard er altijd netjes achter verdwijnen.
import { writeFileSync } from "node:fs";

const INK = "#1f2d4d";
const WHITE = "#fff";

const shape = (d, color, extra = "") => `<path d="${d}" fill="${color}" ${extra}/>`;
const patch = (d, color, extra = "") => shape(d, color, `stroke="none" ${extra}`);
const line = (d, width = 4.5, color = INK) =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}"/>`;
const dot = (x, y, r, color = INK, extra = "") =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="none" ${extra}/>`;
/** Krullen: eerst alle randen, dan alle vullingen, zodat er één omtrek ontstaat. */
const curls = (points, r, color) =>
  points.map(([x, y, q = r]) => dot(x, y, q + 2.5)).join("") +
  points.map(([x, y, q = r]) => dot(x, y, q - 2.5, color)).join("");
/** Glans op donker haar, lokken op licht haar. */
const shine = (color) => (color === INK ? WHITE : INK);

// ---- kleding -------------------------------------------------------------

const BODY = "M16 222C16 168 38 155 76 148c5 15 33 15 38 0 38 7 60 20 60 74z";

const bezier = (p, t) =>
  [0, 1].map((k) => {
    const u = 1 - t;
    return u ** 3 * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t ** 3 * p[3][k];
  });
const ribs = [0.16, 0.33, 0.5, 0.67, 0.84]
  .map((t) => {
    const [a, b] = bezier([[76, 146], [81, 160], [109, 160], [114, 146]], t);
    const [c, d] = bezier([[69, 151], [76, 172], [114, 172], [121, 151]], t);
    return `M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${d.toFixed(1)}`;
  })
  .join("");

const NECKLINES = {
  crew: () => line("M69 150c6 23 46 23 52 0"),
  rib: () => shape("M76 146c5 14 33 14 38 0l7 5c-7 21-45 21-52 0z", WHITE) + line(ribs, 3),
  collar: () => shape("M76 146l-13 8 14 21 18-14 18 14 14-21-13-8c-5 15-33 15-38 0z", WHITE),
  v: (skin) =>
    patch("M79 142h32l-16 38z", skin) +
    shape("M76 145l19 33 19-33 9 5-28 44-28-44z", WHITE),
  hood: (_, color) =>
    shape("M74 142c-16 4-24 12-22 20 12 12 74 12 86 0 2-8-6-16-22-20-2 20-40 20-42 0z", color) +
    line("M84 173v18M106 173v18", 4, WHITE),
};

const stripes = (c) => [172, 186, 200].map((y) => line(`M8 ${y}c40 9 134 9 174 0`, 6, c)).join("");
const dots = (c) =>
  [[33, 181], [48, 170], [56, 188], [72, 180], [119, 181], [134, 188], [142, 170], [157, 181]]
    .map(([x, y]) => dot(x, y, 3.2, c))
    .join("");
const flowers = (c, heart) =>
  [[38, 180], [64, 188], [126, 188], [152, 178]]
    .map(
      ([x, y]) =>
        [0, 72, 144, 216, 288]
          .map((a) => (a * Math.PI) / 180)
          .map((a) => dot((x + 5.5 * Math.sin(a)).toFixed(1), (y - 5.5 * Math.cos(a)).toFixed(1), 4, c))
          .join("") + dot(x, y, 3, heart),
    )
    .join("");

const clothes = (color, neckline, pattern = "") => (skin) =>
  shape(BODY, color) +
  `<g clip-path="url(#body)">${pattern}</g>` +
  shape(BODY, "none") +
  NECKLINES[neckline](skin, color);

// ---- hoofd ---------------------------------------------------------------

const neck = (skin) =>
  shape("M76 100v48c5 15 33 15 38 0v-26z", skin) +
  patch("M77 113c8 13 21 17 37 14-3 12-27 12-37-5z", INK);
const head = (skin) =>
  shape(
    "M70 62c0-20 12-29 33-29s32 11 32 31l-1 32c-1 22-13 33-29 33-17 0-28-10-32-27-11 4-20-3-20-13 0-11 9-16 17-10z",
    skin,
  );
/** Met een baard sluit de lijn van het oor, anders loopt het over in de wang. */
const ear = (skin, closed) =>
  shape(`M71 80C63 72 53 78 53 89c0 10 9 17 20 13${closed ? "z" : ""}`, skin) + line(closed ? "M59.5 88c2-3 5-3 6.5 1" : "M60.5 88c3-4 8-3 9 2", 3.2);

const eyes = [98, 122]
  .map((x) => `<ellipse cx="${x}" cy="85" rx="3.5" ry="5" fill="${INK}" stroke="none"/>`)
  .join("");
const brows = (up) =>
  `<g transform="translate(0 ${-up})">${line("M91 73c4-4 9-4 13-1M117 72c4-3 8-3 11 1")}</g>`;
const nose = line("M111 86c1 6 4 10 5 14-2 3-6 3-8 2", 3.8);

const smile = line("M95 111c6 7 15 7 21-1", 4.2);
const smirk = line("M98 114c7 3 13 1 18-5", 4.2);
const grin = shape("M94 109c8 2 16 1 24-2-1 11-6 15-12 15s-11-4-12-13z", WHITE, 'stroke-width="4"');

const lashes = line("M93.5 82l-4-3M126 82l3.5-3", 3);
const freckles = [[88, 98], [93, 102], [87, 104], [122, 99], [127, 102]]
  .map(([x, y]) => dot(x, y, 1.6))
  .join("");
const blush = dot(89, 101, 5.5, "#ff7a59", 'fill-opacity=".4"') + dot(126, 101, 4.5, "#ff7a59", 'fill-opacity=".4"');
const wrinkles = line("M87 92l-4 1.5M88 97l-3.5 2.5M128 92l2.5 1", 2.6);
const gap = patch("M103 110.5h5v5.5h-5z", INK); // een tand eruit
const hoop =
  `<circle cx="60" cy="113" r="8.5" stroke-width="8"/>` +
  `<circle cx="60" cy="113" r="8.5" stroke="#ffd84d" stroke-width="3.5"/>`;
const stud = `<circle cx="61" cy="104" r="4" fill="${WHITE}" stroke-width="2.5"/>`;

const glasses = (lenses, rest) =>
  patch(lenses, WHITE, 'fill-opacity=".65"') + eyes + line(lenses + rest, 4);
const squareGlasses = glasses(
  "M87 77h21v12c0 4-2 6-6 6h-9c-4 0-6-2-6-6zM113 77h18v12c0 4-2 6-6 6h-6c-4 0-6-2-6-6z",
  "M108 82h5M87 82l-2-.2",
);
const roundGlasses = glasses(
  "M87 86a10.5 10.5 0 1 0 21 0 10.5 10.5 0 1 0-21 0M112.5 86a9.5 9.5 0 1 0 19 0 9.5 9.5 0 1 0-19 0",
  "M108 84h4.500M87 84l-3-.6",
);

// ---- baard ---------------------------------------------------------------

// De baard volgt precies de kaaklijn; de bovenkant loopt door in de bakkebaard.
const JAW = "C78 120 88 129 105 129c16 0 28-11 29-33l.5-12";
const BEARD_TOP = "C131 98 127 104 121 103c-7-4-17-4-24 1-8 2-13-7-14.5-24";
const mouth = patch("M96 111c8 3 14 2 21-1-2 9-6 11-11 11s-8-3-10-10z", WHITE);
const beard = (c) =>
  patch(`M73 76V102${JAW}${BEARD_TOP}L80 74H73z`, c) + line(`M73 102${JAW}${BEARD_TOP}`, 5) + mouth;
const beardBald = (c) =>
  shape(`M72 74L73 102${JAW}${BEARD_TOP}C81 77 78 74 72 74z`, c) + mouth;
const stubble = patch(`M73 80V102${JAW}${BEARD_TOP}H73z`, INK, 'fill-opacity=".28"');
const moustache =
  shape("M90 111c4-9 13-10 20-6 6-4 13-2 16 4-6 3-11 3-16 1-6 3-13 4-20 1z", WHITE, 'stroke-width="3.5"') +
  line("M101 118.500c4 2 8 2 11-1", 3.8);

// ---- haar: [achter het hoofd, over het hoofd] ------------------------------

/** Kort haar: één vorm met rand; begint en eindigt achter het oor. */
const short = (d, color, shineLines) => [
  "",
  shape(`M64 82${d}L71 81z`, color) + line(shineLines, 3.5, shine(color)),
];
/** Lang haar: `back` is de hele omtrek, `hairline` de rand langs het gezicht. */
const long = (back, hairline, color, shineLines) => [
  back,
  patch(`M60 82C56 48 68 23 104 22c34 1 42 28 37 56L${hairline.slice(1)}L60 82z`, color) +
    line(hairline) +
    line(shineLines, 3.5, shine(color)),
];

const HAIR = {
  kort: (c) =>
    short("C56 48 66 19 102 18c31 0 41 20 33.5 49C133 63 131 58 130 53c-14 5-30 5-44 1-2 12-2 26-5 39", c, "M84 32c8-5 18-6 28-4"),
  kuif: (c) =>
    short("C54 48 60 30 82 24c14-4 24-5 32-18 2 5 2 9 1 13 8-4 14-9 18-16 10 20 12 42 2.5 64C133 62 131 56 129 50c-14 6-30 6-42 0-4 12-3 28-6 43", c, "M84 38c12-2 24-6 32-13M100 42c10-1 20-5 27-12"),
  scheiding: (c) =>
    short("C54 46 66 24 88 20c6-8 42-8 50 12 5 12 3 24-2.5 35C133 62 131 58 130 52c-20 2-34-4-43-14-1 18-2 38-6 55", c, "M96 28c12-3 24-1 32 7M100 37c10 1 20 2 28 6"),
  pixie: (c) =>
    short("C52 46 66 15 104 15c32 0 42 26 31.5 53C131 62 130 58 129 52c-10 8-28 10-42 6-4 10-3 24-6 35", c, "M78 46c10-12 24-16 38-14M84 51c11-1 21-5 29-12"),
  opgeschoren: (c) => [
    "",
    patch("M70 50h17c-1 15-3 29-6 43l-9-2z", c, 'fill-opacity=".45"') +
      shape("M68 57C65 31 81 20 104 20c25 0 36 15 31.5 43-12-10-46-12-67.5-6z", c) +
      line("M86 31c8-4 16-5 25-3", 3.5, shine(c)),
  ],
  krul: (c) => [
    "",
    shape("M64 82C60 66 60 52 68 44h19c-3 16-3 34-6 49L71 81z", c) +
      curls([[66, 52, 11], [74, 36], [89, 25], [107, 23], [123, 30], [133, 44], [90, 46, 11], [105, 47, 11], [120, 47, 11]], 13, c) +
      patch("M80 26h42v22H80zM68 34h62v14H68zM65 42h17v28H65z", c) +
      line("M83 31c3-4 8-5 12-3M107 30c4-2 8-1 11 2M94 42c3-3 7-3 10 0M76 47c2-3 6-4 9-2", 3.3, { [INK]: WHITE, [COLORS.grijs]: "#9aa7bd" }[c] ?? "#c98f2b"),
  ],
  kaal: () => ["", line("M88 43c7-4 14-5 21-3", 3)],
  kalend: (c) => [
    "",
    shape("M79 91c4-12 4-24-1-35-7-5-17-3-17 5-8 1-10 11-5 17l15 3z", c) +
      line("M92 45c8-3 18-3 26 0M95 53c7-2 14-2 20 0", 2.8),
  ],
  staart: (c) => [
    shape("M76 30C44 10 14 36 25 74c6 22-3 36-13 46 26 7 46-10 42-36-2-18 4-28 22-30z", c) +
      line("M36 48c-5 16 3 30 1 46", 3.5, shine(c)),
    short("C56 44 70 18 104 18c32 0 41 24 31.5 52C130 54 122 45 108 41c-6 14-22 22-27 52", c, "M74 50c6-10 14-16 26-20M78 60c5-8 11-14 20-19")[1],
  ],
  knot: (c) => [
    shape("M78 14a15 15 0 1 1 30 0 15 15 0 1 1-30 0z", c) + line("M86 12c3-5 8-6 12-4", 3.3, shine(c)),
    short("C56 44 70 20 104 20c32 0 41 23 31.5 50C130 55 122 46 110 41c-8 12-24 20-29 52", c, "M76 50c6-10 14-16 24-18M122 34c5 4 8 9 10 14")[1],
  ],
  staartjes: (c) => [
    shape("M68 62C46 54 30 72 31 96c1 12 10 15 15 8 9-10 17-18 24-28zM132 58c18-8 33 8 31 31-1 11-9 14-14 7-7-9-13-17-19-26z", c) +
      line("M44 76c-3 5-4 10-4 15M150 72c3 4 4 8 4 13", 3.3, shine(c)),
    short("C56 44 70 18 104 18c32 0 41 24 31.500 52C131 60 126 54 118 50l-8 6-7-7-8 9-7-4c-4 10-5 24-7 38".replace(".500", ".5"), c, "M76 46c6-10 14-15 25-18M110 28c6 1 11 4 15 8")[1] +
      dot(63, 66, 5.5) + dot(63, 66, 3, "#ffd84d"),
  ],
  golf: (c) =>
    long(
      shape("M100 14C58 12 44 44 50 76c-13 14 0 28-8 44-11 16 1 30-7 48 20 12 38 6 46-6h40c12 14 28 12 40 4-9-14 3-28-6-44-7-14 3-30-7-44C152 42 140 14 100 14z", c) +
        line("M53 131c-1 5 1 9-1 14M145 108c5 12-1 20 3 32", 3.5, shine(c)),
      "M134.5 80C131 62 125 49 112 41c-6 18-18 30-30 35-2 6-2 11-2 17L71 81",
      c,
      "M112 41c0-8-2-15-6-21M70 54c5-12 12-20 24-25M126 36c5 6 8 12 9 19",
    ),
  steil: (c) =>
    long(
      shape("M100 14C58 12 46 46 49 80c2 30-2 58-7 88 16 6 32 4 42-2h36c12 6 26 6 38 0-7-30-9-58-8-88 1-36-12-64-50-64z", c) +
        line("M57 132c0 5-1 10-1 14M141 108c0 14 1 26 3 38", 3.5, shine(c)),
      "M134.5 78C132 62 128 50 121 42c-12 16-26 22-40 28-1 8-1 15-1 23L71 81",
      c,
      "M121 42c-2-8-6-15-12-22M68 54c5-12 14-20 27-24M82 56c8-4 16-9 22-16",
    ),
  bob: (c) =>
    long(
      shape("M100 14C54 12 42 48 46 88c2 20-3 34-6 46 16 12 32 12 44 6h34c12 6 26 6 38-4-5-16-3-34-4-54 0-42-16-68-52-68z", c) +
        line("M52 110c0 8-1 14-3 21M146 102c0 10 1 18 3 26", 3.5, shine(c)),
      "M134.5 76L127 65l-9 3-5-10-5 11-12 1-5-10-5 12c-4 6-5 13-6 21L71 81",
      c,
      "M74 50c5-12 13-20 26-23",
    ),
  krullang: (c) =>
    long(
      curls([[54, 56], [48, 78], [44, 100], [46, 122], [56, 138], [146, 60], [152, 82], [154, 104], [150, 124], [140, 138], [74, 34, 16], [100, 25, 17], [128, 34, 16]], 15, c) +
        patch("M52 50h96v97H52z", c),
      "M134.5 76C129 62 122 54 110 50c-8 9-24 14-29 43L71 81",
      c,
      "M49 70c-3 5-2 10 1 14M45 112c-2 5 0 9 3 12M150 78c3 5 2 10-1 13M151 108c2 4 1 8-2 11M92 24c5-3 10-3 15 0M72 40c2-4 5-6 9-7",
    ),
};

const COLORS = {
  blond: "#f4c95d", lichtblond: "#fae3a0", bruin: "#8a5230", kastanje: "#6b3d27",
  rood: "#dd6b35", zwart: INK, grijs: "#dfe3ea",
};
const SKIN = {
  licht: "#fbdcc8", perzik: "#f6cfb0", warm: "#f8d8b0", getint: "#dba777", bruin: "#a9714a", donker: "#8a5a3c",
};

// ---- de mensen -----------------------------------------------------------
// `face` ligt over het hoofd, `extra` (oorbellen) over het oor.

const PEOPLE = [
  { bg: "#a9d4ff", skin: "perzik", hair: "kuif", color: "blond", wear: clothes("#ff7a59", "crew"), face: smile },
  { bg: "#ffd0e0", skin: "licht", hair: "golf", color: "lichtblond", wear: clothes("#6c5ce7", "v", flowers(WHITE, "#ffd84d")), face: lashes + grin, extra: hoop, flip: true },
  { bg: "#ffd84d", skin: "donker", hair: "krul", color: "zwart", wear: clothes(WHITE, "rib", stripes("#2456d6")), face: squareGlasses + smile, glasses: true },
  { bg: "#c8f2e2", skin: "warm", hair: "bob", color: "zwart", wear: clothes("#ffd84d", "rib", dots(INK)), face: blush + lashes + smile, extra: stud, brows: false, flip: true },
  { bg: "#ffe2c2", skin: "perzik", hair: "kort", color: "kastanje", wear: clothes("#2aa79b", "collar"), beard: beard(COLORS.kastanje), flip: true },
  { bg: "#a9d4ff", skin: "licht", hair: "steil", color: "rood", wear: clothes(WHITE, "crew", stripes("#3aa83f")), face: lashes + freckles + grin },
  { bg: "#ffb9ad", skin: "warm", hair: "scheiding", color: "zwart", wear: clothes("#2456d6", "hood"), face: smirk },
  { bg: "#e3def9", skin: "bruin", hair: "krullang", color: "zwart", wear: clothes("#ff7a59", "crew", dots(WHITE)), face: lashes + grin, extra: hoop, flip: true },
  { bg: "#ffd84d", skin: "licht", hair: "kaal", color: "rood", wear: clothes("#3aa83f", "crew", stripes(WHITE)), beard: beardBald(COLORS.rood) },
  { bg: "#c8f2e2", skin: "perzik", hair: "staart", color: "blond", wear: clothes("#ff6fa3", "hood"), face: lashes + freckles + smile },
  { bg: "#e3def9", skin: "getint", hair: "kuif", color: "zwart", wear: clothes(WHITE, "crew"), beard: stubble, face: smile, flip: true },
  { bg: "#ffb9ad", skin: "licht", hair: "pixie", color: "grijs", wear: clothes("#2456d6", "collar", flowers("#ffd84d", "#ff7a59")), face: roundGlasses + smile, extra: stud, glasses: true },
  { bg: "#a9d4ff", skin: "donker", hair: "opgeschoren", color: "zwart", wear: clothes("#ffd84d", "crew"), beard: beardBald(INK), flip: true },
  { bg: "#ffe2c2", skin: "perzik", hair: "knot", color: "bruin", wear: clothes(WHITE, "v", dots("#ff7a59")), face: squareGlasses + grin, glasses: true, down: 7 },
  { bg: "#c8f2e2", skin: "licht", hair: "kalend", color: "grijs", wear: clothes("#ff7a59", "collar"), face: moustache, flip: true },
  { bg: "#ffd0e0", skin: "licht", hair: "krul", color: "blond", wear: clothes("#6c5ce7", "rib", stripes(WHITE)), face: roundGlasses + smirk, glasses: true, flip: true },
  { bg: "#ffb9ad", skin: "donker", hair: "krul", color: "grijs", wear: clothes("#2aa79b", "v", flowers("#ffd84d", WHITE)), face: wrinkles + grin, extra: stud },
  { bg: "#e3def9", skin: "warm", hair: "scheiding", color: "grijs", wear: clothes("#3aa83f", "collar"), face: squareGlasses + smile, glasses: true, flip: true },
  { bg: "#ffd84d", skin: "getint", hair: "kort", color: "grijs", wear: clothes("#6c5ce7", "hood"), beard: beard(COLORS.grijs) },
  { bg: "#a9d4ff", skin: "licht", hair: "staartjes", color: "rood", wear: clothes("#ffd84d", "crew", dots("#ff7a59")), face: freckles + grin + gap, kid: true, flip: true },
  { bg: "#c8f2e2", skin: "bruin", hair: "krul", color: "zwart", wear: clothes("#ff7a59", "crew", stripes(WHITE)), face: grin, kid: true },
  { bg: "#ffe2c2", skin: "getint", hair: "steil", color: "zwart", wear: clothes("#ff6fa3", "v"), face: lashes + smile, extra: hoop, flip: true },
  { bg: "#ffd0e0", skin: "perzik", hair: "bob", color: "bruin", wear: clothes("#2aa79b", "rib"), face: roundGlasses + grin, brows: false },
  { bg: "#c8f2e2", skin: "licht", hair: "golf", color: "kastanje", wear: clothes("#2456d6", "crew", stripes("#ffd84d")), beard: beard(COLORS.kastanje), flip: true },
];

function draw(p) {
  const skin = SKIN[p.skin];
  const [back, front] = HAIR[p.hair](COLORS[p.color]);
  const size = p.kid ? 0.84 : 0.96;
  const x = Math.round(100 - 100 * size);
  const y = (p.kid ? 30 : 15) + (p.down ?? 0);
  const place = p.flip
    ? `matrix(${-size} 0 0 ${size} ${200 - x} ${y})`
    : `matrix(${size} 0 0 ${size} ${x} ${y})`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">` +
    `<defs><clipPath id="tile"><rect x="8" y="8" width="184" height="184" rx="38"/></clipPath>` +
    `<clipPath id="body"><path d="${BODY}"/></clipPath></defs>` +
    `<rect x="6" y="6" width="188" height="188" rx="40" fill="${p.bg}"/>` +
    `<g clip-path="url(#tile)"><g transform="${place}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">` +
    back + neck(skin) + `<g transform="translate(0 -9)">${p.wear(skin)}</g>` +
    head(skin) + front + (p.beard ?? "") + ear(skin, Boolean(p.beard)) +
    (p.brows === false ? "" : brows(p.glasses ? 5 : 0)) + eyes + nose + (p.face ?? "") + (p.extra ?? "") +
    `</g></g>` +
    `<rect x="6" y="6" width="188" height="188" rx="40" fill="none" stroke="${INK}" stroke-width="8"/></svg>\n`
  );
}

PEOPLE.forEach((person, i) => {
  const file = `../public/avatars/m${String(i + 1).padStart(2, "0")}.svg`;
  writeFileSync(new URL(file, import.meta.url), draw(person));
});
