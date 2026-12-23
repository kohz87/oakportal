import { recordChangeText } from "@/lib/templates/record-fields/record-change-text";
import type { RecordRow } from "./record-rows";

// Whether text typed in a record value's box is a change: a blank is none, and neither is what the record already gives everywhere the
// documents print it. Text that cannot be used is one, so that what is wrong with it is said.
export function differsFromRecord(row: Pick<RecordRow, "key" | "own">, typed: string): boolean {
  if (typed.trim() === "") return false;
  const { text } = recordChangeText(row.key, typed);
  return row.own.length === 0 || row.own.some((one) => one !== text);
}
