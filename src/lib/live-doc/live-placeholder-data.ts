import { isRecord } from "@/lib/db/is-record";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { LiveState } from "./live-state-schema";

// GeneratedDocument.placeholderData, which automations read, with the answers the live document has now. What came from the records stays as
// it was read.
export function livePlaceholderData(stored: unknown, state: LiveState): Record<string, unknown> {
  const data = isRecord(stored) ? stored : {};
  const answers = Object.entries(state.fields).filter(([key, { value }]) => !isCompanyDerivedKey(key) && (value !== "" || Object.hasOwn(data, key)));
  return { ...data, ...Object.fromEntries(answers.map(([key, { value }]) => [key, value])) };
}
