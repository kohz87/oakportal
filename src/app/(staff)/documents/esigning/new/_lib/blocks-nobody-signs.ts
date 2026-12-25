import type { WizardSignatureBlock } from "./signature-block-fields";
import type { WizardDocument, WizardSigner } from "./wizard-types";

// The signature blocks without a signer, each with its document, for step 2: "Witness (ZZ Resolution, page 2)". One that names somebody who is in the list by now is left out: that signer gets
// it when the step is saved.
export function blocksNobodySigns(blocks: readonly WizardSignatureBlock[], documents: readonly Pick<WizardDocument, "envelopeDocumentId" | "name">[], signers: readonly Pick<WizardSigner, "name">[]): string[] {
  const names = signers.map(({ name }) => name.trim().toLowerCase()).filter((name) => name !== "");
  return blocks
    .filter(({ who }) => !names.some((name) => who.toLowerCase() === name || who.toLowerCase().startsWith(name + ",")))
    .map(({ who, documentId, page }) => who + " (" + (documents.find((one) => one.envelopeDocumentId === documentId)?.name ?? "document") + ", page " + page + ")");
}
