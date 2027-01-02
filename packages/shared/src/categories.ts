import type { Language } from "./types";

/**
 * De naam van elke woordcategorie, per taal. Een taal mag eigen categorieën
 * hebben; de sleutels zijn de bestandsnamen in
 * packages/server/src/data/<taal>/<niveau>/<categorie>.json.
 */
export const CATEGORY_LABELS: Record<Language, Record<string, string>> = {
  nl: {
    animals: "Dieren",
    body: "Lichaam",
    "food-drink": "Eten & drinken",
    nature: "Natuur",
    clothing: "Kleding",
    vehicles: "Voertuigen",
    sports: "Sport",
    "games-toys": "Spel & speelgoed",
    music: "Muziek",
    objects: "Spullen",
    "buildings-places": "Gebouwen & plekken",
    countries: "Landen",
    jobs: "Beroepen",
    "actions-feelings": "Doen & voelen",
    characters: "Personages",
    celebrities: "Beroemd\u00adheden", // mag in een smal vakje afbreken
    "fantasy-holidays": "Fantasie & feest",
    abstract: "Abstract",
    sayings: "Gezegdes",
  },
};

/** De naam van een categorie (of de sleutel zelf, als hij geen naam heeft). */
export function categoryLabel(key: string, language: Language = "nl"): string {
  return CATEGORY_LABELS[language][key] ?? key;
}
