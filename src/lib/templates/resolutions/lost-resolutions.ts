import { RESOLUTIONS_TEXT_KEY } from "./resolutions-text-key";

type Values = Readonly<Record<string, string>>;

// One document of a company in a batch. takes: its template prints the resolutions it is given. own: somebody made a list for this very document; values: what was typed for it alone.
export type GivenTo = { templateId: string; category: string; sections: readonly { attrs: { id: string } }[]; takes: boolean; own: boolean; values: Values };

// The documents of one company that were given resolutions and have no place for them, by template. An own list counts when it is empty too: the document was to have none, and its template would print
// its own. The text shared by the batch may be meant for another document that takes it; then only one that prints resolutions of its own is named.
export function lostResolutions(documents: readonly GivenTo[], shared: Values): string[] {
  const hasText = (values: Values) => (values[RESOLUTIONS_TEXT_KEY] ?? "").trim() !== "";
  // What printed the template's standing resolutions before is sections of its own now (own-sections/preset-as-sections.ts).
  const printsResolutions = ({ category, sections }: GivenTo) => category === "RESOLUTION" || sections.some(({ attrs }) => /^resolution\d*_/.test(attrs.id));
  const isTaken = documents.some((one) => one.takes);
  // What was typed for one document counts in place of the shared text, a blank one too: none for this document.
  const isGiven = (one: GivenTo) => (Object.hasOwn(one.values, RESOLUTIONS_TEXT_KEY) ? hasText(one.values) : hasText(shared) && (!isTaken || printsResolutions(one)));
  return documents.flatMap((one) => (!one.takes && (one.own || isGiven(one)) ? [one.templateId] : []));
}
