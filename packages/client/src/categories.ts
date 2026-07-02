// Nederlandse labels voor de categoriesleutels (afgeleid van de bestandsnamen
// in packages/server/src/data/nl/<niveau>/<categorie>.json). Onbekende sleutels
// vallen terug op de sleutel zelf, zodat een nieuwe categorie nooit crasht —
// hoogstens even onvertaald verschijnt.
const CATEGORY_LABELS: Record<string, string> = {
  animals: "Dieren",
  "food-drink": "Eten & drinken",
  vehicles: "Voertuigen",
  body: "Lichaam",
  nature: "Natuur",
  clothing: "Kleding",
  household: "Huishouden",
  "sports-games-music": "Sport, spel & muziek",
  "buildings-places": "Gebouwen & plekken",
  characters: "Personages",
  "fantasy-holidays": "Fantasie & feest",
  abstract: "Abstract",
};

/** Het NL-label voor een categoriesleutel (fallback: de sleutel zelf). */
export function categoryLabel(key: string): string {
  return CATEGORY_LABELS[key] ?? key;
}
