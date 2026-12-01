import { ConfirmActionButton } from "../../../_shared/ConfirmActionButton";
import { ConfirmMenu } from "../../../_shared/ConfirmMenu";
import { codeLabel } from "@/lib/labels/code-label";
import { unlinkContactAction } from "../actions/unlink-contact-action";
import type { ContactPersonRow } from "./group-contact-links";
import { UnlinkContactButton } from "./UnlinkContactButton";

export interface ContactRowActionsProps {
  companyId: string;
  row: ContactPersonRow;
}

// The Unlink control of one person's row. One role: an Unlink button that asks first. Several roles: an Unlink menu with
// one item per role, so a person who is both director and shareholder can lose just one of them.
export function ContactRowActions({ companyId, row }: ContactRowActionsProps) {
  const contactId = row.contactId;
  if (!contactId) return null;
  const [only, ...others] = row.roles;
  if (only && others.length === 0) {
    return (
      <ConfirmActionButton
        label="Unlink"
        action={unlinkContactAction}
        fields={{ companyId, contactId, relationship: only.relationship }}
        title="Unlink this contact?"
        confirmLabel="Unlink"
        danger
      >
        <p>{row.name + " (" + codeLabel(only.relationship) + ") is no longer linked to this company. The change is kept in the audit history."}</p>
      </ConfirmActionButton>
    );
  }
  return (
    <ConfirmMenu label={"Unlink " + row.name} text="Unlink…">
      {row.roles.map((role) => (
        <UnlinkContactButton key={role.linkId} companyId={companyId} contactId={contactId} relationship={role.relationship} name={row.name} />
      ))}
    </ConfirmMenu>
  );
}
