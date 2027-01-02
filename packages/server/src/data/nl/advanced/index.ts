import { tag } from "../../tag";
import type { WordEntry } from "../../types";
import animals from "./animals.json";
import body from "./body.json";
import foodDrink from "./food-drink.json";
import nature from "./nature.json";
import clothing from "./clothing.json";
import vehicles from "./vehicles.json";
import sports from "./sports.json";
import gamesToys from "./games-toys.json";
import music from "./music.json";
import objects from "./objects.json";
import buildingsPlaces from "./buildings-places.json";
import countries from "./countries.json";
import jobs from "./jobs.json";
import actionsFeelings from "./actions-feelings.json";
import characters from "./characters.json";
import celebrities from "./celebrities.json";
import fantasyHolidays from "./fantasy-holidays.json";
import abstract from "./abstract.json";
import sayings from "./sayings.json";

/**
 * Alle advanced woorden voor het Nederlands, samengevoegd uit de
 * categoriebestanden in deze map. Nieuwe categorie? Voeg een JSON-bestand toe
 * en zet er hier een import- + spread-regel bij.
 */
const words: WordEntry[] = [
  ...tag("nl", "animals", animals),
  ...tag("nl", "body", body),
  ...tag("nl", "food-drink", foodDrink),
  ...tag("nl", "nature", nature),
  ...tag("nl", "clothing", clothing),
  ...tag("nl", "vehicles", vehicles),
  ...tag("nl", "sports", sports),
  ...tag("nl", "games-toys", gamesToys),
  ...tag("nl", "music", music),
  ...tag("nl", "objects", objects),
  ...tag("nl", "buildings-places", buildingsPlaces),
  ...tag("nl", "countries", countries),
  ...tag("nl", "jobs", jobs),
  ...tag("nl", "actions-feelings", actionsFeelings),
  ...tag("nl", "characters", characters),
  ...tag("nl", "celebrities", celebrities),
  ...tag("nl", "fantasy-holidays", fantasyHolidays),
  ...tag("nl", "abstract", abstract),
  ...tag("nl", "sayings", sayings),
];

export default words;
