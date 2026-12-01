import type { EnvelopeTabKey } from "@/server/esigning/envelope-tabs";

// The words on the five tabs of the envelope list.
export const ENVELOPE_TAB_LABELS: Record<EnvelopeTabKey, string> = {
  all: "All",
  attn: "Needs attention",
  wait: "Waiting",
  done: "Completed",
  void: "Voided or expired",
};
