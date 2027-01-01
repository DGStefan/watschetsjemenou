import assert from "node:assert/strict";
import { test } from "node:test";
import { withOrigin } from "./page";

const html = '<meta content="__ORIGIN__/voorbeeld.png" />';
const image = (headers: Record<string, string>) => /content="(.*)"/.exec(withOrigin(html, headers))![1];

test("het voorbeeldplaatje krijgt het volledige webadres", () => {
  assert.equal(image({ host: "localhost:3000" }), "http://localhost:3000/voorbeeld.png");
  assert.equal(
    image({ host: "spel.example", "x-forwarded-proto": "https" }),
    "https://spel.example/voorbeeld.png",
  );
  assert.equal(
    image({ host: "spel.example", "x-forwarded-proto": "https,http" }),
    "https://spel.example/voorbeeld.png",
  );
});

test("een vreemde host komt niet in de pagina", () => {
  assert.equal(image({ host: 'x"><script>alert(1)</script>' }), "/voorbeeld.png");
  assert.equal(image({}), "/voorbeeld.png");
});
