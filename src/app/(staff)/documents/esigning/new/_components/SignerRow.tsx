"use client";

import { useState, type ReactNode } from "react";
import { Button, SelectInput } from "@/components/ui";
import { colourVar } from "./colour-var";
import { initialsOf } from "../_lib/initials-of";
import type { SignerEditContext } from "../_lib/signer-edit-context";
import type { GroupLetter, SigningOrderChoice, WizardSigner } from "../_lib/wizard-types";
import { SignerEditForm } from "./SignerEditForm";

export interface SignerRowProps {
  signer: WizardSigner;
  index: number;
  count: number;
  colour: string;
  order: SigningOrderChoice;
  /** The other signers, so an edit cannot take one of their email addresses. */
  others: WizardSigner[];
  onGroup: (group: GroupLetter) => void;
  onMove: (by: -1 | 1) => void;
  onEdit: (patch: { name: string; email: string; contactId: string | null }) => void;
  /** What the edit form needs from the step. */
  edit: SignerEditContext;
  /** Set when the email is one the contact keeps for another company. */
  emailCompany?: string;
  onRemove: () => void;
  onPending: (pending: boolean) => void;
  pin?: ReactNode;
}

// One signer in the order list: number or initials, name, role, email, and the order, edit and remove controls.
export function SignerRow({ signer, index, count, colour, order, others, onGroup, onMove, onEdit, edit, emailCompany, onRemove, onPending, pin }: SignerRowProps) {
  const [editing, setEditing] = useState(false);
  // Said after an edit that Contacts did not take in full.
  const [note, setNote] = useState<string | null>(null);
  const badge = order === "Sequential" ? String(index + 1) : initialsOf(signer.name);
  if (editing) {
    return (
      <div className="li boxed" id={"signer-" + signer.id}>
        <span className="a">
          <SignerEditForm
            signer={signer}
            others={others}
            context={edit}
            onPending={onPending}
            emailCompany={emailCompany}
            onCancel={() => setEditing(false)}
            onSave={(patch, said) => {
              onEdit(patch);
              setNote(said);
              setEditing(false);
            }}
          />
        </span>
      </div>
    );
  }
  return (
    <div className="li sgr esg-wrap-row" id={"signer-" + signer.id}>
      {/* The app's avatar, ringed in the colour of this signer's field boxes. It stays outside .a, whose spans are small and muted. */}
      <span className="avatar esg-signer-avatar" style={colourVar(colour)}>
        {badge}
      </span>
      <span className="a">
        <b>{signer.name + " · " + signer.role}</b>
        {signer.email ? <span>{signer.email}</span> : <span className="esg-amber">No email. Use Edit to add one.</span>}
        {signer.email && emailCompany ? <span className="esg-amber">{"This email is kept for " + emailCompany}</span> : null}
        {note ? (
          <span className="esg-amber" role="status">
            {note}
          </span>
        ) : null}
      </span>
      <span className="esg-row-acts">
        {order === "Groups" ? (
          <SelectInput
            className="grp-sel"
            aria-label={"Group for " + signer.name}
            value={signer.group}
            onChange={(event) => onGroup(event.currentTarget.value as GroupLetter)}
            options={(["A", "B", "C", "D"] as const).map((group) => ({ value: group, label: "Group " + group }))}
          />
        ) : null}
        {order === "Sequential" ? (
          <>
            <Button size="sm" icon="arrowUp" disabled={index === 0} aria-label={"Move up: " + signer.name} onClick={() => onMove(-1)}>
              Up
            </Button>
            <Button size="sm" icon="arrowDown" disabled={index === count - 1} aria-label={"Move down: " + signer.name} onClick={() => onMove(1)}>
              Down
            </Button>
          </>
        ) : null}
        {pin}
        <Button size="sm" aria-label={"Edit " + signer.name} onClick={() => setEditing(true)}>
          Edit
        </Button>
        <Button size="sm" variant="ghost" aria-label={"Remove " + signer.name} onClick={onRemove}>
          Remove
        </Button>
      </span>
    </div>
  );
}
