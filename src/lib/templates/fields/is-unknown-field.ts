import { fieldLabel } from "@/lib/labels/field-label";
import { PLACEHOLDER_CATALOGUE, REPEAT_BLOCKS } from "@/lib/templates/placeholder-catalogue";
import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";

// Every field the records or a list of people fill in.
const FILLED = new Set([...PLACEHOLDER_CATALOGUE, ...REPEAT_BLOCKS.flatMap(({ fields }) => fields), ...Object.values(PERSON_FIELDS).flat()].map(({ key }) => key));
// The beginnings under which any name is a question, or a detail of somebody who is picked.
const ASKED_HEADS = new Set(["custom", "item", "meeting", "resolution", "agreement", "service", "fee", "system", "selectedDirector", "selectedShareholder", "selectedContact"]);
// The details a picked person has, whatever they are called there ("nominee.address").
const PERSON_DETAILS = new Set([...FILLED].filter((key) => /^(officer|shareholder|director|contact)\./.test(key)).map((key) => key.split(".")[1]!));
const FILLED_HEADS = new Set([...FILLED].map((key) => key.split(".")[0]!));

// Whether nobody knows what a field stands for: no record fills it in, and its name does not say it is a question. label: what it is called where it is used, if anything; one that somebody gave it makes it known.
// A name without a dot is always a question ("amount"), as it is for whoever makes a document.
export function isUnknownField(key: string, label?: string): boolean {
  const [head, ...rest] = key.split(".") as [string, ...string[]];
  if (rest.length === 0 || FILLED.has(key) || ASKED_HEADS.has(head) || (label !== undefined && label !== fieldLabel(key))) return false;
  return FILLED_HEADS.has(head) || !PERSON_DETAILS.has(rest.join("."));
}
