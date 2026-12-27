"use client";

import { useState } from "react";
import { Card, ConfirmDialog } from "@/components/ui";
import { SamePersonQuestions } from "@/app/(staff)/_shared/SamePersonQuestions";
import { isSameName } from "@/lib/contacts/is-same-name";
import { countNoun } from "@/lib/labels/count-noun";
import type { SignerInput } from "../_lib/add-signer";
import type { SignerEditContext } from "../_lib/signer-edit-context";
import { autoPlaceAbout } from "../_lib/auto-place-about";
import { blocksNobodySigns } from "../_lib/blocks-nobody-signs";
import { findSameSigner } from "../_lib/find-same-signer";
import { moveSigner } from "../_lib/move-signer";
import { removeSigner } from "../_lib/remove-signer";
import { setSignerGroup } from "../_lib/set-signer-group";
import type { SignerSource } from "../_lib/signer-source-types";
import { splitNewSigners } from "../_lib/split-new-signers";
import { whyNotSigner } from "../_lib/why-not-signer";
import type { GroupLetter, WizardSigner } from "../_lib/wizard-types";
import { ContactSearchCard } from "./ContactSearchCard";
import { ManualSignerForm } from "./ManualSignerForm";
import { OfficerSourcesCard } from "./OfficerSourcesCard";
import { PartedSigners } from "./PartedSigners";
import { PinnedCard } from "./PinnedCard";
import { PinToggle } from "./PinToggle";
import { SelfSignerButton } from "./SelfSignerButton";
import { SignerList } from "./SignerList";
import { SignerOrderControl } from "./SignerOrderControl";
import { useSameSigners } from "./use-same-signers";
import { useOfficerPeople } from "./use-officer-people";
import { usePinnedSigners } from "./use-pinned-signers";
import { WizardColumns } from "./WizardColumns";
import type { WizardControls } from "./wizard-controls";
import { useSignerEmailCompanies } from "./use-signer-email-companies";

// Step 2: signers from the company, Contacts or by hand, and the order. Who signs what follows from the fields on step 3; CC is on step 4.
export function StepSigners({ ctl }: { ctl: WizardControls }) {
  const { state } = ctl;
  const [removing, setRemoving] = useState<WizardSigner | null>(null);
  const officers = useOfficerPeople(state.companyId);
  const emailCompanies = useSignerEmailCompanies(state.signers, state.companyId);
  const pins = usePinnedSigners(ctl.pickers.canPinSigners, state.companyId);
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
  const { same, note } = useSameSigners(ctl, () => {
    officers.reload();
    pins.reload();
  });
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
  const editContext = (signer: WizardSigner): SignerEditContext => ({
    companyId: state.companyId,
    myEmail: ctl.pickers.me?.email ?? "",
    person: personOf(signer),
    loading: officers.status === "loading",
    listFailed: officers.status === "failed",
    canSaveContact: ctl.pickers.canSaveContact,
    canUpdateContact: ctl.pickers.canUpdateContact,
    canLinkOfficer: ctl.pickers.canLinkOfficer,
    canReadContacts: ctl.pickers.canReadContacts,
    signerContactIds: state.signers.flatMap((other) => (other.id !== signer.id && other.contactId ? [other.contactId] : [])),
    onSaved: () => {
      officers.reload();
      pins.reload();
    },
    askSame: same.known?.questions.some(({ name }) => isSameName(name, signer.name)) ? <SamePersonQuestions same={same} names={[signer.name]} /> : null,
  });
  const count = removing ? fieldCount(removing.id) : 0;
  const unsigned = blocksNobodySigns(ctl.blocks ?? [], state.documents, state.signers);
  const signersCard = (
    <Card id="wizard-signers" className="card-chosen" title="Signers" subtitle={state.signers.length + " added"}>
      {/* First, because on a phone the bar with Next covers what is further down. */}
      {unsigned.length > 0 ? (
        <p className="foot-note esg-amber" role="status">
          Nobody signs here yet: {unsigned.join("; ")}. Add who does, then choose them for it on Place fields.
        </p>
      ) : null}
      {state.placesWaiting ? <p className="foot-note">Next suggests where each person signs. {autoPlaceAbout({ aiOn: ctl.pickers.aiOn === true, aiNeedsDefault: ctl.pickers.aiNeedsDefault, canSetUpConnectors: ctl.pickers.canSetUpConnectors })}.</p> : null}
      <PartedSigners ctl={ctl} />
      <SamePersonQuestions same={same} names={[...state.signers, ...officers.people].map(({ name }) => name)} />
      {note ? (
        <p className="foot-note esg-amber" role="status">
          {note}
        </p>
      ) : null}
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
        // The edit waits on the server, so it is put on the signers as they are by then.
        onEdit={ctl.editSigner}
        edit={editContext}
        emailCompany={(signer) => emailCompanies[signer.id]}
        onRemove={(signerId) => {
          const signer = state.signers.find((item) => item.id === signerId);
          if (signer && fieldCount(signerId) > 0) setRemoving(signer);
          else remove(signerId);
        }}
        onPending={ctl.setPending}
        pin={(signer) => pinFor(signer.name, signer.contactId, signer.email)}
      />
    </Card>
  );
  const pinnedCard = ctl.pickers.canPinSigners ? (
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
  ) : null;
  const contactsCard = (
    <ContactSearchCard companyId={state.companyId} isAdded={isAdded} onAdd={add} pin={(source) => pinFor(source.name, source.contactId, source.email)} />
  );
  const someoneElse = (
    <div className="wiz-narrow-form">
      <ManualSignerForm
        onAdd={(input) => add({ ...input, address: "", officerId: null })}
        canSaveContact={ctl.pickers.canSaveContact}
        whyNot={whyNot}
        signerContactIds={signerContactIds}
        myEmail={ctl.pickers.me?.email ?? ""}
        onPending={(on) => ctl.setPending("manual", on)}
      />
    </div>
  );
  const officersCard = (
    <OfficerSourcesCard
      companyName={state.companyName}
      people={officers.people}
      status={officers.status}
      isAdded={isAdded}
      onAddAll={addAll}
      onAdd={add}
    />
  );
  // Main column: who signs, then where to find people. Side column: Pinned, then Someone else, directly under each other. With no
  // company there are no people of one to show, so Contacts follows Signers.
  return (
    <>
      <WizardColumns
        main={
          <>
            {signersCard}
            {state.companyId ? officersCard : null}
            {contactsCard}
          </>
        }
        side={
          <>
            {pinnedCard}
            {someoneElse}
          </>
        }
      />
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
    </>
  );
}
