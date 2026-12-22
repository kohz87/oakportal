import type { LivePerson } from "@/lib/live-doc/live-state-schema";

// Who a person is in the keys of their signature lines: the record they were read from, or, when somebody else was typed in their place, a name
// of this document alone. No signer is then found by the record, and boxes placed for the person before no longer belong to the lines.
export function personSignKey({ key, other }: Pick<LivePerson, "key" | "other">): string {
  return other ? "other:" + other : key;
}
