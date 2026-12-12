"use client";

import { useState } from "react";
import { Card, ConfirmDialog } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { SignerInput } from "../_lib/add-signer";
import { findSameSigner } from "../_lib/find-same-signer";
import { moveSigner } from "../_lib/move-signer";
import { removeSigner } from "../_lib/remove-signer";
import { setSignerGroup } from "../_lib/set-signer-group";
import type { SignerSource } from "../_lib/signer-source-types";
import { splitNewSigners } from "../_lib/split-new-signers";
import { whyNotSigner } from "../_lib/why-not-signer";
import type { GroupLetter, WizardSigner } from "../_lib/wizard-types";
import { ContactSearchCard } from "./ContactSearchCard";
import { CopyToCard } from "./CopyToCard";
import { ManualSignerForm } from "./ManualSignerForm";
import { OfficerSourcesCard } from "./OfficerSourcesCard";
import { SignerList } from "./SignerList";
import { SignerOrderControl } from "./SignerOrderControl";
import type { WizardControls } from "./wizard-controls";

// Step 2: signers from the company, Contacts or by hand; the order; and CC copies. Who signs what follows from the fields on step 3.
export function StepSigners({ ctl }: { ctl: WizardControls }) {
  const { state } = ctl;
  const [removing, setRemoving] = useState<WizardSigner | null>(null);
  const isAdded = (source: SignerSource) => findSameSigner(state.signers, source) !== null;
  const whyNot = (input: { contactId: string | null; name: string; email: string }) => whyNotSigner(state.signers, input);
  // Adds one person, or says why not.
  const add = (input: SignerInput): string | void => {
    const why = whyNot(input);
    if (why) return why;
    ctl.addSigners([input]);
  };
  const addAll = (people: SignerSource[]): string[] => {
    const { fresh, skipped } = splitNewSigners(state.signers, people);
    ctl.addSigners(fresh);
    return skipped;
  };
  const signerContactIds = state.signers.flatMap((signer) => (signer.contactId ? [signer.contactId] : []));
  const fieldCount = (signerId: string) => state.fields.filter((field) => field.signerId === signerId).length;
  // The fields go on screen at once; the server drops them when the signers are saved.
  const remove = (signerId: string) => {
    const next = removeSigner(state.signers, state.fields, signerId);
    ctl.update({ signers: next.signers });
    ctl.setFields(next.fields, false);
  };
  const count = removing ? fieldCount(removing.id) : 0;
  return (
    <div className="row">
      <div className="grow esg-col">
        <Card id="wizard-signers" title="Signers" subtitle={state.signers.length + " added"}>
          <SignerOrderControl value={state.order} onChange={(order) => ctl.update({ order })} />
          <SignerList
            signers={state.signers}
            order={state.order}
            onGroup={(signerId: string, group: GroupLetter) => ctl.update({ signers: setSignerGroup(state.signers, signerId, group) })}
            onMove={(index, by) => ctl.update({ signers: moveSigner(state.signers, index, by) })}
            onEdit={(signerId, patch) =>
              ctl.update({ signers: state.signers.map((signer) => (signer.id === signerId ? { ...signer, ...patch } : signer)) })
            }
            onRemove={(signerId) => {
              const signer = state.signers.find((item) => item.id === signerId);
              if (signer && fieldCount(signerId) > 0) setRemoving(signer);
              else remove(signerId);
            }}
            onPending={ctl.setPending}
          />
        </Card>
        {state.companyId ? (
          <OfficerSourcesCard
            companyId={state.companyId}
            companyName={state.companyName}
            isAdded={isAdded}
            whyNot={whyNot}
            onAddAll={addAll}
            onAdd={add}
            onPending={ctl.setPending}
            canLinkOfficer={ctl.pickers.canLinkOfficer}
            signerContactIds={signerContactIds}
          />
        ) : null}
        <ContactSearchCard isAdded={isAdded} whyNot={whyNot} onAdd={add} onPending={ctl.setPending} />
        <ManualSignerForm
          onAdd={(input) => add({ ...input, address: "", officerId: null })}
          canSaveContact={ctl.pickers.canSaveContact}
          whyNot={whyNot}
          signerContactIds={signerContactIds}
          onPending={(on) => ctl.setPending("manual", on)}
        />
      </div>
      {/* Not sticky: it starts level with the Signers card and stays there. */}
      <aside className="side-col wiz-side esg-col-still">
        <CopyToCard
          copyTo={state.copyTo}
          alwaysCc={ctl.pickers.alwaysCc}
          onChange={(copyTo) => ctl.update({ copyTo })}
          onPending={(on) => ctl.setPending("cc", on)}
        />
      </aside>
      <ConfirmDialog
        open={removing !== null}
        title={"Remove " + (removing?.name ?? "this signer") + "?"}
        confirmLabel="Remove"
        danger
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) remove(removing.id);
          setRemoving(null);
        }}
      >
        <p className="mut">{countNoun(count, "field") + " placed for this signer will be removed too."}</p>
      </ConfirmDialog>
    </div>
  );
}
