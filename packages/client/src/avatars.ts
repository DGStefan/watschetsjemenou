// De beschikbare avatars per set (bestanden in /public/avatars/).
// Mensen en dieren worden getekend door de scripts in packages/client/scripts.
const ids = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => prefix + String(i + 1).padStart(2, "0"));

export const AVATAR_SETS = [
  { title: "Mislukte dieren", avatars: ids("d", 16) },
  { title: "Mensen", avatars: ids("m", 24) },
  { title: "Monstertjes", avatars: ids("a", 12) },
];

export const AVATARS = AVATAR_SETS.flatMap((set) => set.avatars);

/** URL van een avatar-id; een onbekende waarde wordt a01, net als op de server. */
export function avatarUrl(id: string): string {
  const safe = AVATARS.includes(id) ? id : "a01";
  return `/avatars/${safe}.svg`;
}

/** Een willekeurige avatar (voor de standaardkeuze). */
export function randomAvatar(): string {
  return AVATARS[Math.floor(Math.random() * AVATARS.length)];
}
