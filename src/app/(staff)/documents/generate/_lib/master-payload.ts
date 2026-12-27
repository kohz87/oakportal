import { ownValue } from "@/lib/own-value";

// The shared values as they are sent: those asked for, an unanswered one blank. Nothing stands in for an answer, so a section whose rule
// tests it keeps its own default.
export function masterPayload(keys: readonly string[], values: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(keys.map((key) => [key, ownValue(values, key) ?? ""]));
}
