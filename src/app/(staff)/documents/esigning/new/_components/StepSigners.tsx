"use client";

import { Card } from "@/components/ui";
import { addSigner } from "../_lib/add-signer";
import type { SignerInput } from "../_lib/add-signer";
import { moveSignerUp } from "../_lib/move-signer-up";
import { setSignerGroup } from "../_lib/set-signer-group";
import { removeSigner } from "../_lib/remove-signer";
import { documentsCovered } from "../_lib/documents-covered";
import { toggleSignerDocument } from "../_lib/toggle-signer-document";
import type { SignerSource } from "../_lib/signer-source-types";
import type { GroupLetter, WizardSigner } from "../_lib/wizard-types";
import { ContactSearchCard } from "./ContactSearchCard";
import { CopyToCard } from "./CopyToCard";
import { DocumentSignersMatrix } from "./DocumentSignersMatrix";
import { ManualSignerForm } from "./ManualSignerForm";
import { OfficerSourcesCard } from "./OfficerSourcesCard";
import { SignerList } from "./SignerList";
import { SignerOrderControl } from "./SignerOrderControl";
import { WizardNav } from "./WizardNav";
import type { WizardControls } from "./wizard-controls";

// Step 2: signers from the company, Contacts or by hand; the order; who signs which document; and CC copies.
export function StepSigners({ ctl }: { ctl: WizardControls }) {
  const { state } = ctl;
  const documentIds = state.documents.map((document) => document.envelopeDocumentId);
  const ready = state.signers.length > 0 && documentsCovered(state);
  const isAdded = (source: SignerSource) =>
    state.signers.some(
      (signer: WizardSigner) =>
        (source.contactId !== null && signer.contactId === source.contactId) || signer.name === source.name,
    );
  const addFrom = (input: SignerInput) => ctl.update({ signers: addSigner(state.signers, documentIds, input) });
  const changeGroup = (signerId: string, group: GroupLetter) =>
    ctl.update({ signers: setSignerGroup(state.signers, signerId, group) });
  const toggle = (documentId: string, signerId: string, checked: boolean) => {
    const next = toggleSignerDocument(state.signers, state.fields, documentId, signerId, checked);
    ctl.update({ signers: next.signers });
    ctl.setFields(next.fields, true);
  };
  return (
    <div className="row">
      <div className="grow esg-col">
        <Card title="Signers" subtitle={state.signers.length + " added"}>
          <SignerOrderControl value={state.order} onChange={(order) => ctl.update({ order })} />
          <SignerList
            signers={state.signers}
            order={state.order}
            onGroup={changeGroup}
            onMoveUp={(index) => ctl.update({ signers: moveSignerUp(state.signers, index) })}
            onRemove={(signerId) => {
              const next = removeSigner(state.signers, state.fields, signerId);
              ctl.update({ signers: next.signers });
              ctl.setFields(next.fields, true);
            }}
          />
        </Card>
        {state.signers.length > 0 && state.documents.length > 0 ? (
          <DocumentSignersMatrix
            documents={state.documents}
            signers={state.signers}
            busy={ctl.busy !== null}
            onToggle={toggle}
            onVisibility={(documentId, visibility) => void ctl.setVisibility(documentId, visibility)}
          />
        ) : null}
        {state.companyId ? (
          <OfficerSourcesCard
            companyId={state.companyId}
            companyName={state.companyName}
            isAdded={isAdded}
            onAdd={(source) => addFrom(source)}
          />
        ) : null}
        <ContactSearchCard isAdded={isAdded} onAdd={(source) => addFrom(source)} />
        <ManualSignerForm onAdd={(input) => addFrom({ ...input, address: "", contactId: null, officerId: null })} />
      </div>
      <aside className="side-col wiz-side">
        <CopyToCard copyTo={state.copyTo} onChange={(copyTo) => ctl.update({ copyTo })} />
        <WizardNav
          onBack={() => ctl.goTo(1)}
          onNext={() => void ctl.nextFromSigners()}
          nextLabel="Next: place fields"
          nextDisabled={!ready}
          busy={ctl.busy !== null}
        />
      </aside>
    </div>
  );
}
