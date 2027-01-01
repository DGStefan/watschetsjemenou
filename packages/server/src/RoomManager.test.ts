import assert from "node:assert/strict";
import { test } from "node:test";
import { RoomManager } from "./RoomManager";

test("een nieuw spel krijgt een code die nog niet bestaat", () => {
  const rooms = new RoomManager();
  const codes = ["AAAAA", "AAAAA", "BBBBB"];
  const next = () => codes.shift()!;
  assert.equal(rooms.create(next).code, "AAAAA");
  assert.equal(rooms.create(next).code, "BBBBB", "AAAAA was al bezet");
  assert.match(rooms.create().code, /^[A-HJKMNP-Z2-9]{5}$/);
});
