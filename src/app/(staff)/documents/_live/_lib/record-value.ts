import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { PickedValue } from "@/server/generation/live/picked-answer";

// What the records say for a value somebody changed, to go back to: as the document was made with it, else as the page read it (record). Null
// when it is not known, and for a field that still has it.
export function recordValue(live: LiveDocument, key: string, made: LiveDocument | null, record: Readonly<Record<string, string>>): PickedValue | null {
  const now = live.state.fields[key];
  if (!now || (now.source !== "person" && now.source !== "batch")) return null;
  const was = made && Object.hasOwn(made.state.fields, key) ? made.state.fields[key]! : null;
  if (was && was.source !== "person" && was.source !== "batch") return { value: was.value, source: was.source, sourceNote: was.sourceNote, idKey: was.idKey };
  return Object.hasOwn(record, key) ? { value: record[key]!, source: "company", sourceNote: null, idKey: null } : null;
}
