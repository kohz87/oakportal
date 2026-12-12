export type EnvelopeRowActionKind = "continue" | "remind" | "view";

// The one button of a row. Continue reopens a draft in the wizard, for someone who can use it; Remind is for an open envelope whose
// signers get emails and someone can be reminded; anything else, or a person without the right, gets View.
export function envelopeRowAction(
  status: string,
  opensWizard: boolean,
  canEdit: boolean,
  canRemind: boolean,
): EnvelopeRowActionKind {
  if (opensWizard) return "continue";
  if ((status === "SENT" || status === "IN_PROGRESS") && canEdit && canRemind)
    return "remind";
  return "view";
}
