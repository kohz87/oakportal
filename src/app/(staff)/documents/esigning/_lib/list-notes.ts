import type { EnvelopeTabKey } from "@/server/esigning/envelope-tabs";

// Short notes under the list tools: what the tab counts follow, and what the Needs attention tab holds.
export function listNotes(params: { tab: EnvelopeTabKey; q: string }): string[] {
  const notes: string[] = [];
  if (params.q) notes.push("Tab counts are filtered: they show only envelopes matching “" + params.q + "”.");
  if (params.tab === "attn") {
    notes.push("Needs attention lists envelopes a signer declined. Drafts are under Drafts; expired ones are under Voided or expired.");
  }
  return notes;
}
