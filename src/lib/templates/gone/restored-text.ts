import { namesInShort } from "../clear/names-in-short";

/** What came back with a template or section because it prints it, and what it prints that could not: by name. */
export type RestoredWith = { sections: string[]; missing: string[] };

// What a restore says beyond that it was done; "" when there is nothing more to say. "Its sections ZZ Footer and ZZ Address came back too. ZZ Notes could not be brought back: …"
export function restoredText({ sections, missing }: RestoredWith): string {
  const [many, lost] = [sections.length > 1, missing.length > 1];
  return [
    ...(sections.length > 0 ? ["Its section" + (many ? "s " : " ") + namesInShort(sections) + " came back too."] : []),
    ...(missing.length > 0 ? [namesInShort(missing) + ", which it prints, could not be brought back. No document can be made until " + (lost ? "they are" : "it is") + " restored or taken out."] : []),
  ].join(" ");
}
