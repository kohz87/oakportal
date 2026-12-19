import type { EnvelopeTabKey } from "@/server/esigning/envelope-tabs";

// Short notes under the list tools: what the tab counts follow, and what the Needs attention tab holds.
export function listNotes(params: { tab: EnvelopeTabKey; q: string; company?: string }): string[] {
  const notes: string[] = [];
  const parts = [
    ...(params.q ? ["envelopes matching “" + params.q + "”"] : []),
    ...(params.company ? [(params.q ? "company names" : "envelopes for company names") + " matching “" + params.company + "”"] : []),
  ];
  if (parts.length > 0) notes.push("Tab counts are filtered: they show only " + parts.join(" and ") + ".");
  if (params.tab === "attn") {
    notes.push("Needs attention lists envelopes a signer declined. Drafts are under Drafts; expired ones are under Voided or expired.");
  }
  return notes;
}
