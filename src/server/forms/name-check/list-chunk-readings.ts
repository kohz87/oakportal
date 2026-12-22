import { REGISTER_WORD_FORMS } from "./register-pattern-words";

/** Most readings one chunk of a key may have before its pattern becomes a loose one. */
const READINGS_LIMIT = 200;

// Every way a short run of a key can be read, each as a pattern piece: at each place the plain letter, or any known word that starts
// there (with all its plural and similar forms), then the rest of the run read the same ways. So PARTNERSSHIPPING-style runs are read
// both as PARTNER + SHIPPING and as PARTNERSHIP + PING. Null when there are more readings than the limit.
export function listChunkReadings(chunk: string): string[] | null {
  const tails: Set<string>[] = Array.from({ length: chunk.length + 1 }, () => new Set<string>());
  tails[chunk.length]?.add("");
  for (let at = chunk.length - 1; at >= 0; at--) {
    const here = tails[at] ?? new Set<string>();
    for (const rest of tails[at + 1] ?? []) here.add(chunk[at] + rest);
    for (const [word, forms] of REGISTER_WORD_FORMS) {
      if (!chunk.startsWith(word, at)) continue;
      for (const rest of tails[at + word.length] ?? []) here.add("(?:" + forms.join("|") + ")" + rest);
    }
    if (here.size > READINGS_LIMIT) return null;
  }
  return [...(tails[0] ?? [])];
}
