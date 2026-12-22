import type { LiveDocument } from "./live-document";
import { liveYearEnd } from "./live-year-end";

const FEES = "company.directorsFees";

// The document with the directors' fees blank when it is about another financial year than the saved one they were read for; back at that
// year they return. Fees somebody typed stay. The same document when nothing changes.
export function dropOtherYearFees(saved: LiveDocument, live: LiveDocument): LiveDocument {
  const [read, now] = [saved.state.fields[FEES], live.state.fields[FEES]];
  if (!read || !now || read.source === "person" || now.source === "person") return live;
  const value = liveYearEnd(saved) === liveYearEnd(live) ? read.value : "";
  return value === now.value ? live : { doc: live.doc, state: { ...live.state, fields: { ...live.state.fields, [FEES]: { ...read, value } } } };
}
