import type { LiveDocument } from "@/lib/live-doc/live-document";
import { sameJson } from "@/lib/live-doc/same-json";

// Whether two wordings of a document say the same. When a value was read from the record does not count: each reading has another time, and is nobody's change.
export function sameWording(a: LiveDocument, b: LiveDocument): boolean {
  const said = ({ doc, state }: LiveDocument) => ({ doc, state: { ...state, fields: Object.fromEntries(Object.entries(state.fields).map(([key, field]) => [key, { ...field, at: "" }])) } });
  return sameJson(said(a), said(b));
}
