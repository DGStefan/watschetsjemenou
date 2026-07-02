import assert from "node:assert/strict";
import { test } from "node:test";
import { dictionary } from "./Dictionary";

test("categoryFor geeft de categorie van een bekend woord", () => {
  assert.equal(dictionary.categoryFor("aap"), "animals");
  assert.equal(dictionary.categoryFor("aardappel"), "food-drink");
});

test("categoryFor is ongevoelig voor hoofdletters/spaties (zoals aliasesFor)", () => {
  assert.equal(dictionary.categoryFor("  AAP  "), "animals");
});

test("categoryFor geeft undefined voor een onbekend woord", () => {
  assert.equal(dictionary.categoryFor("ietsdaternietis"), undefined);
});
