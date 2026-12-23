import { isRecord } from "@/lib/db/is-record";

export const EMPTY_DETAILS_HIDDEN = "nothing";

// Whether a template says (attrs.emptyDetails on the top node of its editor JSON) that a detail a listed person does not have prints nothing and does not keep a document from being finalised. That is
// what filling a Word file did, so a template made from one says so. In every other template such a gap is marked and has to be filled.
export function hidesEmptyDetails(doc: unknown): boolean {
  return isRecord(doc) && isRecord(doc.attrs) && doc.attrs.emptyDetails === EMPTY_DETAILS_HIDDEN;
}
