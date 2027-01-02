import assert from "node:assert/strict";
import { test } from "node:test";
import { CATEGORY_LABELS, type Language } from "@krabbelketen/shared";
import { wordSets } from "./data";
import { normalize } from "./matching";

// Bewust: bij deze woorden is een ander woord uit de lijst ook een goede gok.
const SHARED = new Set(["ballon", "beker", "paddenstoel"]);

for (const [language, levels] of Object.entries(wordSets)) {
  const entries = Object.values(levels).flat();

  test(`${language}: geen woord staat er twee keer in`, () => {
    const where = new Map<string, string>();
    const double: string[] = [];
    for (const { word, category } of entries) {
      const key = normalize(word);
      if (where.has(key)) double.push(`${word} (${where.get(key)} en ${category})`);
      where.set(key, category);
    }
    for (const { word, aliases } of entries) {
      for (const alias of aliases.map(normalize)) {
        if (where.has(alias) && alias !== normalize(word) && !SHARED.has(alias)) {
          double.push(`${alias} (ook alias van ${word})`);
        }
      }
    }
    assert.deepEqual(double, []);
  });

  test(`${language}: elke categorie heeft genoeg woorden om los te kiezen`, () => {
    for (const [level, words] of Object.entries(levels)) {
      const count = new Map<string, number>();
      for (const { category } of words) count.set(category, (count.get(category) ?? 0) + 1);
      const small = [...count].filter(([, n]) => n < 20);
      assert.deepEqual(small, [], level);
    }
  });

  test(`${language}: elke categorie heeft een naam, en andersom`, () => {
    const used = new Set(entries.map((entry) => entry.category));
    const named = Object.keys(CATEGORY_LABELS[language as Language]);
    assert.deepEqual([...used].sort(), named.sort());
  });
}
