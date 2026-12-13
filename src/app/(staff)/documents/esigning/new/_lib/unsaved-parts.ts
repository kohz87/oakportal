import type { WizardState } from "./wizard-types";

// Which parts of the wizard differ from what the server last had. Ids are ignored on signers and copy recipients, so a server id is not an edit.
export function unsavedParts(
  saved: WizardState,
  now: WizardState,
): { title: boolean; recipients: boolean; fields: boolean; delivery: boolean } {
  const withoutIds = (value: unknown) => JSON.stringify(value, (key, inner) => (key === "id" ? undefined : inner));
  // A field follows its signer by position, so a rename or a new id for the signer is not an edit to the field.
  const fieldsOf = (state: WizardState) =>
    JSON.stringify(state.fields.map((field) => ({ ...field, signerId: state.signers.findIndex((s) => s.id === field.signerId) })));
  return {
    // The server trims a title, so spaces at either end are not an edit.
    title: saved.title.trim() !== now.title.trim(),
    recipients:
      withoutIds({ order: saved.order, signers: saved.signers, copyTo: saved.copyTo, access: saved.delivery.access }) !==
      withoutIds({ order: now.order, signers: now.signers, copyTo: now.copyTo, access: now.delivery.access }),
    fields: fieldsOf(saved) !== fieldsOf(now),
    delivery: JSON.stringify(saved.delivery) !== JSON.stringify(now.delivery),
  };
}
