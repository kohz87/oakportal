// One settings section with a patch applied. The stored keys stay (unknown ones too), each patch key is set, and a null in
// the patch removes that key. The result is a new object; neither argument is changed.
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";

export function mergeSettingsSection(stored: unknown, patch: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = structuredClone(asJsonRecord(stored));
  for (const [key, value] of Object.entries(patch)) {
    if (key === "__proto__" || value === undefined) continue;
    if (value === null) {
      delete next[key];
    } else {
      next[key] = structuredClone(value);
    }
  }
  return next;
}
