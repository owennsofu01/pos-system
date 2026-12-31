import { randomInt } from "node:crypto";

// No 0/O, 1/l/I: these get read aloud and copied by hand.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function temporaryPassword(): string {
  const part = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${part()}-${part()}-${part()}`;
}
