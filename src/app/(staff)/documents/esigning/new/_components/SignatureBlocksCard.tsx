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

// The signature blocks of the documents without a box: a person says who signs each, and its fields are placed on its lines.
export function SignatureBlocksCard({ blocks, documents, signers, onAssign }: SignatureBlocksCardProps) {
  if (blocks.length === 0) return null;
  const nameOf = (id: string) => documents.find((document) => document.envelopeDocumentId === id)?.name ?? "";
  return (
    <Card title="Who signs here?">
      <p className="foot-note">These signature blocks have no signature field. Choose who signs and the fields are placed.</p>
      {blocks.map((block) => (
        <Field key={block.documentId + block.key} label={block.who + " (" + nameOf(block.documentId) + ", page " + block.page + ")"}>
          <SelectInput
            value=""
            onChange={(event) => (event.currentTarget.value ? onAssign(block, event.currentTarget.value) : undefined)}
            options={[{ value: "", label: "Choose a signer" }, ...signers.map((signer) => ({ value: signer.id, label: signer.name }))]}
          />
        </Field>
      ))}
    </Card>
  );
}
