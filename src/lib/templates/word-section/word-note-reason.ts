import type { ConversionNote } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";

// What never printed where the section stands, or only says how the page lies: a section may go without it.
const HARMLESS = ["header-footer", "header-field", "comment", "hidden-text", "hidden-field", "columns", "landscape", "page-break"];
const CONDITION = "a condition";
const REPEAT = "a part that repeats for each person";
const NAMES: Record<string, string> = {
  picture: "a picture, shape or text box",
  "field-picture": "a picture, shape or text box",
  footnote: "a footnote",
  symbol: "a symbol from a symbol font",
  partial: "another Word section",
  "signature-marker": "a place to sign",
  "word-code": "something Word works out by itself, such as a page number",
  contents: "a part Word builds itself, such as a table of contents",
  "heading-number": "a number Word gives a heading by itself",
  "list-unknown": "numbering that could not be read",
  "field-name": "a field with a name Oakportal cannot use",
  "person-outside-list": "a detail of a person",
  "agreement-block": "the services, fees or companies of an agreement",
};

// What keeps a Word section from being brought over, of what the converter could not carry ("a picture, shape or text box (at “Fees”)"), or null when nothing of it matters.
export function wordNoteReason(notes: readonly ConversionNote[]): string | null {
  const note = notes.find((one) => one.part === "missing" && !HARMLESS.includes(one.code));
  if (!note) return null;
  // Oakcloud wrote the name of the other section where it stands.
  const other = note.code === "partial" ? /\[Partial: ([^\]]+)\]/.exec(note.place)?.[1] : undefined;
  if (note.code === "partial") return NAMES.partial + (other ? ", “" + other + "”" : "");
  const name = NAMES[note.code] ?? (note.code.startsWith("condition") ? CONDITION : note.code.startsWith("repeat") ? REPEAT : "something only Word can show");
  return name + (note.place ? " (" + note.place.charAt(0).toLowerCase() + note.place.slice(1) + ")" : "");
}
