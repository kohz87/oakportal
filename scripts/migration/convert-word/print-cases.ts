import { isItemFieldTag } from "../../../src/lib/templates/oak-doc/is-item-field-tag";
import { fillOakDoc } from "../../../src/lib/templates/oak-doc/fill-oak-doc";
import type { OakDocFill } from "../../../src/lib/templates/oak-doc/oak-doc-types";
import type { ConvertedOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { convertedKey } from "../../../src/lib/templates/oak-doc/to-tiptap/converted-key";
import { isBlankedPersonField } from "../../../src/lib/templates/oak-doc/to-tiptap/is-blanked-person-field";
import { isUnknownPersonField } from "../../../src/lib/templates/oak-doc/to-tiptap/is-unknown-person-field";
import { repeatOfTag } from "../../../src/lib/templates/oak-doc/to-tiptap/repeat-of-tag";
import { prepareWordCopy } from "../../../src/lib/templates/oak-doc/to-tiptap/prepare-word-copy";
import type { PrintCase } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import { sampleFill, SAMPLE_RESOLUTIONS } from "../../../src/lib/templates/oak-doc/to-tiptap/sample-fill";
import { coverConditions } from "./cover-conditions";

// Resolutions without a subject, the second of them without wording.
const SHORT_RESOLUTIONS = "## " + SAMPLE_RESOLUTIONS[0]!.heading + "\n" + SAMPLE_RESOLUTIONS[0]!.wording + "\n## " + SAMPLE_RESOLUTIONS[1]!.heading;

// The answers both templates are printed with: everything filled with two people in every list and post; as little filled as a document that can be finalised may have; and, where the file repeats text for people, one of them and three; what is not known of people left out; then what prints only on a condition none of these met.
// A field of the text itself that stays empty keeps a document from being finalised, on both roads. So only one that nothing printed asks for, such as one a condition tests, is left empty; and everything about a listed person but the name.
// tested: what conditions are told on Oakportal's side instead of the value that prints.
// source: the Word file to fill, a copy without its headers and footers.
export async function printCases(bytes: Uint8Array, converted: ConvertedOakDoc): Promise<{ source: Uint8Array; cases: { answers: PrintCase["answers"]; fill: OakDocFill; data: Record<string, unknown>; tested?: Record<string, string> }[] }> {
  const copy = await prepareWordCopy(bytes, true);
  const fillWith = (people: number) => sampleFill(copy, converted.fields, { when: "", values: {}, officers: people, people });
  const full = fillWith(2);
  // What the agreement gives is always there.
  let empty = Object.keys(full.fill.values).filter((tag) => tag !== "resolution.items" && !tag.startsWith("agreement"));
  const least = () => {
    const made = sampleFill(copy, converted.fields, { when: "", values: { ...Object.fromEntries(empty.map((tag) => [tag, ""])), "resolution.items": SHORT_RESOLUTIONS }, officers: 2, people: 2 });
    for (const [list, person] of Object.entries(made.fill.items).flatMap(([tag, people]) => people.map((one) => [repeatOfTag(tag)?.kind, one] as const))) {
      // One that Word leaves standing, as nobody can fill it, is never filled with nothing.
      const isOpen = (tag: string) => list !== undefined && isUnknownPersonField(list, convertedKey(tag)) && !isBlankedPersonField(list, convertedKey(tag));
      for (const tag of Object.keys(person.values)) if (!isOpen(tag) && (!/\.name$/i.test(tag) || tag.startsWith("item."))) person.values[tag] = "";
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
  // Details nobody knows of a person are absent there, not empty: a condition that asks for one refuses the document. So once with all of them absent, which is told as refused or not and, when it is, once more with those empty that a condition asks for.
  const isKnown = (tag: string) => !/^(director|shareholder|officer|contact)\./.test(tag) || /\.(name|isCorporate)$/.test(tag);
  const asked = new Set(copy.conditions.map(({ field }) => field));
  const leaveOut = (kept: (tag: string) => boolean) => {
    const made = least();
    for (const person of Object.values(made.fill.items).flat()) person.values = Object.fromEntries(Object.entries(person.values).filter(([tag]) => isKnown(tag) || kept(tag)));
    return { answers: "details left out" as const, ...made };
  };
  const out = copy.tags.every(isKnown) && [...asked].every(isKnown) ? [] : [leaveOut(() => false), ...([...asked].every(isKnown) ? [] : [leaveOut((tag) => asked.has(tag))])];
  const repeats = copy.tags.some((tag) => tag.startsWith("repeat."));
  const shown = [
    { answers: "everything filled" as const, ...full },
    ...(empty.length > 0 || repeats || copy.tags.includes("resolution.items") ? [{ answers: "nothing optional filled" as const, ...blank }] : []),
    ...(repeats ? [{ answers: "one person" as const, ...fillWith(1) }, { answers: "three people" as const, ...fillWith(3) }] : []),
  ];
  const conditional = [];
  for (const answers of coverConditions(copy.conditions, shown.map(({ fill }) => fill))) {
    const about = (isPerson: boolean) => Object.fromEntries(Object.entries(answers).filter(([tag]) => isItemFieldTag(tag) === isPerson));
    const [own, people] = [about(false), about(true)];
    const make = (values: Record<string, string>) => {
      const made = sampleFill(copy, converted.fields, { when: "", values, officers: 2, people: 2 });
      for (const person of Object.values(made.fill.items).flat()) {
        Object.assign(person.values, people);
        for (const tag of Object.keys(people)) delete person.dates[tag];
      }
      return made;
    };
    // Text that stands on "is empty" while the field itself prints elsewhere: a document like that can't be finalised, so the field prints as filled and only the condition is told that it is empty.
    const wanted = (await fillOakDoc(copy.bytes, make(own).fill)).unresolvedTags.filter((tag) => own[tag] === "");
    const made = make(Object.fromEntries(Object.entries(own).filter(([tag]) => !wanted.includes(tag))));
    for (const tag of wanted) made.fill.conditionValues![tag] = "";
    conditional.push({ answers: "conditional text" as const, ...made, tested: Object.fromEntries(wanted.map((tag) => [convertedKey(tag), ""])) });
  }
  return { source: copy.bytes, cases: [...shown, ...out, ...conditional] };
}
