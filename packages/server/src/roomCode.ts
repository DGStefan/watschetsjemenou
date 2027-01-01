import { randomInt } from "node:crypto";

// Een willekeurige spelcode: 5 hoofdletters en cijfers. Verwarrende tekens
// (0/O, 1/I/L) zijn weggelaten, zodat de code goed over te typen is.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export const randomRoomCode = (length = 5): string =>
  Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
