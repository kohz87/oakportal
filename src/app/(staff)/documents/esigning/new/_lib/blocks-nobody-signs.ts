import type { WizardSignatureBlock } from "./signature-block-fields";
import type { WizardDocument, WizardSigner } from "./wizard-types";

// The signature blocks without a signer, each with its document, for step 2: "Witness (ZZ Resolution, page 2)". One for a contact or a post of somebody who is in the list by now is left
// out: that signer gets it when the step is saved. A name alone gives nobody a block.
export function blocksNobodySigns(blocks: readonly WizardSignatureBlock[], documents: readonly Pick<WizardDocument, "envelopeDocumentId" | "name">[], signers: readonly Pick<WizardSigner, "contactId" | "officerId">[]): string[] {
  const keys = signers.flatMap(({ contactId, officerId }) => [...(contactId ? ["contact:" + contactId] : []), ...(officerId ? ["officer:" + officerId] : [])]);
  return blocks
    .filter(({ personKey, again }) => !again && (personKey === null || !keys.includes(personKey)))
    .map(({ who, documentId, page }) => who + " (" + (documents.find((one) => one.envelopeDocumentId === documentId)?.name ?? "document") + ", page " + page + ")");
}
