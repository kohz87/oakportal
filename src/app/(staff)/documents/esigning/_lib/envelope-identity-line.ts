import { countNoun } from "@/lib/labels/count-noun";
import { envelopeReference } from "@/lib/labels/envelope-reference";

// "Ref AB12CD · 2 documents · Jane Tan, Ken Lim +1": the reference, the document count, then the first two signer names.
export function envelopeIdentityLine(row: { id: string; documentCount: number; followUp?: { signers: { name: string }[] } | null }): string {
  const parts = ["Ref " + envelopeReference(row.id), countNoun(row.documentCount, "document")];
  const names = (row.followUp?.signers ?? []).map((signer) => signer.name);
  if (names.length > 0) {
    const shown = names.slice(0, 2).join(", ");
    const more = names.length - 2;
    parts.push(more > 0 ? shown + " +" + more : shown);
  }
  return parts.join(" · ");
}
