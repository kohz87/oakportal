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
import { PinnedCard } from "./PinnedCard";
import { PinToggle } from "./PinToggle";
import { SelfSignerButton } from "./SelfSignerButton";
import { SignerEmailBox } from "./SignerEmailBox";
import { SignerList } from "./SignerList";
import { SignerOrderControl } from "./SignerOrderControl";
import { useOfficerPeople } from "./use-officer-people";
import { usePinnedSigners } from "./use-pinned-signers";
import type { WizardControls } from "./wizard-controls";

// Step 2: signers from the company, Contacts or by hand; the order; and CC copies. Who signs what follows from the fields on step 3.
export function StepSigners({ ctl }: { ctl: WizardControls }) {
  const { state } = ctl;
  const [removing, setRemoving] = useState<WizardSigner | null>(null);
  const officers = useOfficerPeople(state.companyId);
  const pins = usePinnedSigners(ctl.pickers.canPinSigners);
  const isAdded = (source: SignerSource) => findSameSigner(state.signers, source) !== null;
  const whyNot = (input: { contactId: string | null; name: string; email: string; officerIds?: string[] }) => whyNotSigner(state.signers, input);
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
  // The company officer a signer was added from, if any.
  const personOf = (signer: WizardSigner) =>
    officers.people.find(
      (person) =>
        (signer.officerId !== null && person.officerIds?.includes(signer.officerId)) || (signer.contactId !== null && person.contactId === signer.contactId),
    ) ?? null;
  // Pin buttons show once the pinned list is known, and only for someone with a contact. One with no email says why they cannot be pinned.
  const pinFor = (name: string, contactId: string | null, email: string) => {
    if (!ctl.pickers.canPinSigners || pins.status !== "done" || contactId === null) return null;
    const pinned = pins.isPinned(contactId);
    const reason = !pinned && email.trim() === "" ? "Add an email to pin" : null;
    return (
      <PinToggle
        name={name}
        pinned={pinned}
        disabledReason={reason}
        busy={pins.busyId === contactId}
        error={pins.errorId === contactId && !pinned ? pins.error : null}
        onToggle={() => void pins.toggle(contactId)}
      />
    );
  };
  const count = removing ? fieldCount(removing.id) : 0;
  return (
    <div className="row">
      <div className="grow esg-col">
        {ctl.pickers.canPinSigners ? (
          <PinnedCard
            pinned={pins.pinned}
            status={pins.status}
            busyId={pins.busyId}
            // A refused pin is said beside its own button; the card says why someone could not be unpinned.
            error={pins.errorId !== null && pins.isPinned(pins.errorId) ? pins.error : null}
            isAdded={isAdded}
            onAdd={add}
            onUnpin={(contactId) => void pins.toggle(contactId)}
            onRetry={pins.retry}
          />
        ) : null}
        <Card id="wizard-signers" title="Signers" subtitle={state.signers.length + " added"}>
          <SignerOrderControl value={state.order} onChange={(order) => ctl.update({ order })} />
          <SelfSignerButton
            me={ctl.pickers.me ?? null}
            signers={state.signers}
            onAdd={(me) => add({ ...me, role: "", address: "", contactId: null, officerId: null })}
          />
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
            pin={(signer) => pinFor(signer.name, signer.contactId, signer.email)}
            below={(signer) => (
              <SignerEmailBox
                signer={signer}
                person={personOf(signer)}
                loading={officers.status === "loading"}
                canLinkOfficer={ctl.pickers.canLinkOfficer}
                others={state.signers.filter((other) => other.id !== signer.id)}
                onSaved={(patch, kept) => {
                  ctl.editSigner(signer.id, patch);
                  // The People list shows only what Contacts holds: an email typed for this envelope alone stays on the signer.
                  const person = personOf(signer);
                  if (person && kept.saved) officers.patch({ ...person, ...patch, hasUnlinkedPost: kept.linked ? false : person.hasUnlinkedPost });
                }}
                onPending={(pending) => ctl.setPending("email:" + signer.id, pending)}
              />
            )}
          />
        </Card>
        {state.companyId ? (
          <OfficerSourcesCard
            companyName={state.companyName}
            people={officers.people}
            status={officers.status}
            isAdded={isAdded}
            onAddAll={addAll}
            onAdd={add}
          />
        ) : null}
        <ContactSearchCard isAdded={isAdded} onAdd={add} pin={(source) => pinFor(source.name, source.contactId, source.email)} />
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
