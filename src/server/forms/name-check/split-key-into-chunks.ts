import { REGISTER_WORD_FORMS } from "./register-pattern-words";

// Cuts a key where no known word runs across the cut, so each piece can be read on its own (the readings of the whole key are then
// the readings of each piece one after the other). A key with no overlapping words falls apart into single letters.
export function splitKeyIntoChunks(key: string): string[] {
  const chunks: string[] = [];
  let start = 0;
  let reach = 0;
  for (let at = 0; at < key.length; at++) {
    if (at > start && at >= reach) {
      chunks.push(key.slice(start, at));
      start = at;
    }
    for (const [word] of REGISTER_WORD_FORMS) if (key.startsWith(word, at)) reach = Math.max(reach, at + word.length);
  }
  if (start < key.length) chunks.push(key.slice(start));
  return chunks;
}
