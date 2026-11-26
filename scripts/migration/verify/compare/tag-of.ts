import { createHmac, randomBytes } from "node:crypto";

// A key made fresh for each run: the same value gets the same tag within one report, but a tag cannot be guessed by
// hashing candidate values (for example every possible ID number).
const RUN_KEY = randomBytes(16);

export function tagOf(text: string): string {
  return createHmac("sha256", RUN_KEY).update(text).digest("hex").slice(0, 10);
}
