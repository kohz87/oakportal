import type { DuplicateReason } from "@/server/contacts/collect-duplicate-pairs";

const LABELS: Record<DuplicateReason, string> = {
  SAME_ID_NUMBER: "Same ID number",
  SAME_NAME_AND_CONTACT: "Same name and a shared email or phone",
  SIMILAR_NAME: "Very similar company name",
};

// Plain-language reasons for one pair, joined with a middle dot.
export function describeDuplicateReasons(reasons: readonly DuplicateReason[]): string {
  return reasons.map((reason) => LABELS[reason]).join(" · ");
}
