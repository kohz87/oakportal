"use client";

import { Card, Field, SelectInput } from "@/components/ui";
import type { WizardSignatureBlock } from "../_lib/signature-block-fields";
import type { WizardDocument, WizardSigner } from "../_lib/wizard-types";

export interface SignatureBlocksCardProps {
  blocks: readonly WizardSignatureBlock[];
  documents: readonly WizardDocument[];
  signers: readonly WizardSigner[];
  onAssign: (block: WizardSignatureBlock, signerId: string) => void;
}

// The signature blocks a person has to say the signer of: those without a box, and those whose signer may be somebody else of the same name. Its fields are placed on its lines.
export function SignatureBlocksCard({ blocks, documents, signers, onAssign }: SignatureBlocksCardProps) {
  if (blocks.length === 0) return null;
  const nameOf = (id: string) => documents.find((document) => document.envelopeDocumentId === id)?.name ?? "";
  return (
    <Card id="wizard-blocks" title="Who signs here?">
      <p className="foot-note">Choose who signs, and the fields are placed.</p>
      {blocks.map((block) => (
        <Field key={block.documentId + block.key} label={block.who + " (" + nameOf(block.documentId) + ", page " + block.page + ")"}>
          <SelectInput
            value=""
            onChange={(event) => (event.currentTarget.value ? onAssign(block, event.currentTarget.value) : undefined)}
            options={[{ value: "", label: "Choose a signer" }, ...signers.map((signer) => ({ value: signer.id, label: signer.name }))]}
          />
          {block.again ? <span className="foot-note">The company’s record has two people of this name.</span> : null}
        </Field>
      ))}
    </Card>
  );
}
