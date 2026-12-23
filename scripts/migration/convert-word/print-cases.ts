import { fillOakDoc } from "../../../src/lib/templates/oak-doc/fill-oak-doc";
import type { OakDocFill } from "../../../src/lib/templates/oak-doc/oak-doc-types";
import type { ConvertedOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { prepareWordCopy } from "../../../src/lib/templates/oak-doc/to-tiptap/prepare-word-copy";
import type { PrintCase } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import { sampleFill, SAMPLE_RESOLUTIONS } from "../../../src/lib/templates/oak-doc/to-tiptap/sample-fill";

// Resolutions without a subject, the second of them without wording.
const SHORT_RESOLUTIONS = "## " + SAMPLE_RESOLUTIONS[0]!.heading + "\n" + SAMPLE_RESOLUTIONS[0]!.wording + "\n## " + SAMPLE_RESOLUTIONS[1]!.heading;

// The answers both templates are printed with: everything filled with two people in every list and post; as little filled as a document that can be finalised may have; and, where the file repeats text for people, one of them and three.
// A field of the text itself that stays empty keeps a document from being finalised, on both roads. So only one that nothing printed asks for, such as one a condition tests, is left empty; and everything about a listed person but the name.
// source: the Word file to fill, a copy without its headers and footers.
export async function printCases(bytes: Uint8Array, converted: ConvertedOakDoc): Promise<{ source: Uint8Array; cases: { answers: PrintCase["answers"]; fill: OakDocFill; data: Record<string, unknown> }[] }> {
  const copy = await prepareWordCopy(bytes);
  const fillWith = (people: number) => sampleFill(copy, converted.fields, { when: "", values: {}, officers: people, people });
  const full = fillWith(2);
  // What the agreement gives is always there.
  let empty = Object.keys(full.fill.values).filter((tag) => tag !== "resolution.items" && !tag.startsWith("agreement"));
  const least = () => {
    const made = sampleFill(copy, converted.fields, { when: "", values: { ...Object.fromEntries(empty.map((tag) => [tag, ""])), "resolution.items": SHORT_RESOLUTIONS }, officers: 2, people: 2 });
    for (const person of Object.values(made.fill.items).flat()) {
      for (const tag of Object.keys(person.values)) if (!/\.name$/i.test(tag) || tag.startsWith("item.")) person.values[tag] = "";
      person.dates = {};
    }
    return made;
  };
  let blank = least();
  // Filling one can bring in text that asks for another.
  for (let missing = (await fillOakDoc(copy.bytes, blank.fill)).unresolvedTags; missing.some((tag) => empty.includes(tag)); missing = (await fillOakDoc(copy.bytes, blank.fill)).unresolvedTags) {
    empty = empty.filter((tag) => !missing.includes(tag));
    blank = least();
  }
  const repeats = copy.tags.some((tag) => tag.startsWith("repeat."));
  return {
    source: copy.bytes,
    cases: [
      { answers: "everything filled", ...full },
      ...(empty.length > 0 || repeats || copy.tags.includes("resolution.items") ? [{ answers: "nothing optional filled" as const, ...blank }] : []),
      ...(repeats ? [{ answers: "one person" as const, ...fillWith(1) }, { answers: "three people" as const, ...fillWith(3) }] : []),
    ],
  };
}
