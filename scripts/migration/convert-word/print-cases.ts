import type { OakDocFill } from "../../../src/lib/templates/oak-doc/oak-doc-types";
import type { ConvertedOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { prepareWordCopy } from "../../../src/lib/templates/oak-doc/to-tiptap/prepare-word-copy";
import type { PrintCase } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import { sampleFill } from "../../../src/lib/templates/oak-doc/to-tiptap/sample-fill";

// The answers both templates are printed with: everything filled with two people in every list and post, nothing filled that can stay blank, and, where the file repeats text for people, one of them and three.
// source: the Word file to fill, a copy without its headers and footers.
export async function printCases(bytes: Uint8Array, converted: ConvertedOakDoc): Promise<{ source: Uint8Array; cases: { answers: PrintCase["answers"]; fill: OakDocFill; data: Record<string, unknown> }[] }> {
  const copy = await prepareWordCopy(bytes);
  const fillWith = (people: number) => sampleFill(copy, converted.fields, { when: "", values: {}, officers: people, people });
  const full = fillWith(2);
  // What the agreement gives is always there. A person in a list has at least a name.
  const fields = Object.keys(full.fill.values).filter((tag) => tag !== "resolution.items" && !tag.startsWith("agreement"));
  const blank = sampleFill(copy, converted.fields, { when: "", values: Object.fromEntries(fields.map((tag) => [tag, ""])), officers: 2, people: 2 });
  for (const person of Object.values(blank.fill.items).flat()) {
    for (const tag of Object.keys(person.values)) if (!/\.name$/i.test(tag)) person.values[tag] = "";
    person.dates = {};
  }
  const repeats = copy.tags.some((tag) => tag.startsWith("repeat."));
  return {
    source: copy.bytes,
    cases: [
      { answers: "everything filled", ...full },
      ...(fields.length > 0 || repeats ? [{ answers: "nothing optional filled" as const, ...blank }] : []),
      ...(repeats ? [{ answers: "one person" as const, ...fillWith(1) }, { answers: "three people" as const, ...fillWith(3) }] : []),
    ],
  };
}
