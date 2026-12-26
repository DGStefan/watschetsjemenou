import assert from "node:assert/strict";
import { test } from "node:test";
import { matchGuess } from "./matching";

const result = (guess: string, target: string) => matchGuess(guess, target).result;

test("-y en -ie aan het eind zijn dezelfde spelling, beide kanten op", () => {
  for (const [a, b] of [
    ["Lolly", "Lollie"],
    ["mummy", "mummie"],
    ["hockey", "hockie"],
    ["lolly's", "lollies"],
    ["een pony", "ponie"],
  ]) {
    assert.equal(result(a, b), "exact", `${a} -> ${b}`);
    assert.equal(result(b, a), "exact", `${b} -> ${a}`);
  }
});

test("een tikfout bovenop de andere spelling telt als bijna", () => {
  assert.equal(result("loly", "lollie"), "close");
});

test("andere woorden blijven fout", () => {
  assert.equal(result("spook", "lollie"), "wrong");
  assert.equal(result("yoga", "ieoga"), "wrong"); // alleen aan het woordeinde
});
