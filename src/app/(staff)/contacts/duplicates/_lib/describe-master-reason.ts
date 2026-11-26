import type { MasterReason } from "@/server/contacts/order-pair-by-master";

// Why the record on the left of a duplicate pair is the one that stays in a merge.
export function describeMasterReason(reason: MasterReason, keptLinks: number, otherLinks: number): string {
  if (reason === "MORE_LINKS") return "It has more company links (" + keptLinks + " against " + otherLinks + ").";
  if (reason === "OLDER") return "Both have " + keptLinks + (keptLinks === 1 ? " company link" : " company links") + ", and it is the older record.";
  return "Both records are alike, so the first listed stays.";
}
