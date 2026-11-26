"use client";

import { Card } from "@/components/ui";
import { signerColour } from "../_lib/signer-colour";
import { stripExtension } from "../_lib/strip-extension";
import type { CopyVisibility, WizardDocument, WizardSigner } from "../_lib/wizard-types";
import { SignerChip } from "./SignerChip";

export interface DocumentSignersMatrixProps {
  documents: WizardDocument[];
  signers: WizardSigner[];
  busy: boolean;
  onToggle: (documentId: string, signerId: string, checked: boolean) => void;
  onVisibility: (documentId: string, visibility: CopyVisibility) => void;
}

// Who signs which document, and who gets each signed copy. A copy rule is saved as soon as it changes.
export function DocumentSignersMatrix({ documents, signers, busy, onToggle, onVisibility }: DocumentSignersMatrixProps) {
  return (
    <Card title="Who signs which document" subtitle="Untick anyone who does not sign a document">
      <div className="dmx-wrap">
        <table className="t dmx">
          <thead>
            <tr>
              <th>Document</th>
              {signers.map((signer, index) => (
                <th key={signer.id}>
                  <SignerChip name={signer.name} colour={signerColour(index)} />
                </th>
              ))}
              <th>Copy goes to</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((document) => (
              <tr key={document.envelopeDocumentId}>
                <td>
                  <b>{stripExtension(document.name)}</b>
                </td>
                {signers.map((signer) => (
                  <td key={signer.id}>
                    <input
                      type="checkbox"
                      aria-label={signer.name + " signs " + stripExtension(document.name)}
                      checked={signer.documentIds.includes(document.envelopeDocumentId)}
                      onChange={(event) => onToggle(document.envelopeDocumentId, signer.id, event.currentTarget.checked)}
                    />
                  </td>
                ))}
                <td>
                  <select className="input" aria-label="Who gets a copy" value={document.visibility}
                    disabled={busy}
                    onChange={(event) => onVisibility(document.envelopeDocumentId, event.currentTarget.value as CopyVisibility)}
                  >
                    <option value="EVERYONE">Everyone in the envelope</option>
                    <option value="SIGNERS_ONLY">Only its signers</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="foot-note">Who gets a copy is saved as you change it.</p>
    </Card>
  );
}
