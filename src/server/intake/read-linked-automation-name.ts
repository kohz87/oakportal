import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { asRecord } from "./as-record";

// The name of the automation that linked an item made somewhere else (a form response), as intake shows it. Null when none
// did. An item an automation made itself names it in its source instead.
export function readLinkedAutomationName(changes: unknown): string | null {
  const name = asRecord(changes)?.linkedByAutomationName;
  return typeof name === "string" && name !== "" ? maskIdText(name) : null;
}
