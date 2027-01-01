// De beschikbare avatars per set (bestanden in /public/avatars/).
const ids = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => prefix + String(i + 1).padStart(2, "0"));

export const AVATAR_SETS = [
  { title: "Monstertjes", avatars: ids("a", 12) },
  { title: "Mensen", avatars: ids("m", 16) }, // zie scripts/avatars-mensen.mjs
];

export const AVATARS = AVATAR_SETS.flatMap((set) => set.avatars);

/** URL van een avatar-id; valt terug op de eerste bij een onbekende waarde. */
export function avatarUrl(id: string): string {
  const safe = AVATARS.includes(id) ? id : AVATARS[0];
  return `/avatars/${safe}.svg`;
}

/** Een willekeurige avatar (voor de standaardkeuze). */
export function randomAvatar(): string {
  return AVATARS[Math.floor(Math.random() * AVATARS.length)];
}
