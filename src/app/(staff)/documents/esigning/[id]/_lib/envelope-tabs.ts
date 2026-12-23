import type { DocumentTab } from "@/components/ui/document-tab-types";
import type { DocumentRow } from "./document-rows";
import type { EnvelopeView } from "./envelope-types";

type Envelope = {
  status: EnvelopeView["status"];
  documents: readonly Pick<EnvelopeView["documents"][number], "id" | "toRead">[];
  recipients: readonly Pick<EnvelopeView["recipients"][number], "type" | "status" | "documentIds">[];
};

// The tabs of an envelope's documents, each with how it stands: how many of the people who sign it have, "Signed", or "To read". The certificate is complete by being there.
export function envelopeTabs({ status, documents, recipients }: Envelope, rows: readonly DocumentRow[]): DocumentTab[] {
  return rows.map(({ key, name, documentId, certificate }): DocumentTab => {
    if (certificate) return { id: key, name: "Certificate", state: "done", note: "Completed" };
    const document = documents.find(({ id }) => id === documentId);
    if (!document) return { id: key, name, state: status === "COMPLETED" ? "done" : "none", note: status === "COMPLETED" ? "Signed" : undefined };
    if (document.toRead) return { id: key, name, state: "none", note: "To read" };
    const signers = recipients.filter((one) => one.type === "SIGNER" && one.documentIds.includes(document.id));
    const signed = signers.filter((one) => one.status === "SIGNED").length;
    if (status === "COMPLETED" || (signers.length > 0 && signed === signers.length)) return { id: key, name, state: "done", note: "Signed" };
    return signers.length === 0 ? { id: key, name, state: "none" } : { id: key, name, state: "none", note: signed + " of " + signers.length + " signed", count: signed + "/" + signers.length };
  });
}
