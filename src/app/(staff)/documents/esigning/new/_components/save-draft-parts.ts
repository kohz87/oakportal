import { saveDeliveryAction } from "../actions/save-delivery-action";
import { formSummaryText } from "../../../../_shared/form-summary-text";
import { applySavedRecipientIds } from "../_lib/apply-saved-recipient-ids";
import { recipientInputs } from "../_lib/payload-inputs";
import { unsavedParts } from "../_lib/unsaved-parts";
import type { WizardField, WizardState } from "../_lib/wizard-types";
import { saveSignersStep } from "./save-signers-step";
import type { WizardStore } from "./wizard-store";

export interface SaveDraftDeps {
  /** The last state the server had, from the controls. */
  saved: WizardState;
  persistFields(envelopeId: string, fields: WizardField[]): Promise<boolean>;
}

/** Parts saved even when nothing changed, e.g. delivery when a step is left. */
export interface ForcedParts {
  recipients?: boolean;
  fields?: boolean;
  delivery?: boolean;
}

export type DraftPartsOutcome =
  | { ok: true; envelopeId: string }
  | { ok: false; part: "title" | "recipients" | "fields" | "delivery"; message: string | null };

// Saves every part that differs from the server (title, signers, fields, delivery, in that order), plus any forced part.
// It stops at the first failure and names the part; message is null when the title or field save already showed its own error.
export async function saveDraftParts(
  store: WizardStore,
  deps: SaveDraftDeps,
  envelopeId: string,
  force: ForcedParts = {},
): Promise<DraftPartsOutcome> {
  const parts = unsavedParts(deps.saved, store.latest.current);
  let current = store.latest.current;
  // Always asked, so a title save already running is waited for; the queue shows its own refusal.
  if (!(await store.saveTitle(envelopeId, current.title))) return { ok: false, part: "title", message: null };
  if (parts.recipients || force.recipients) {
    const saved = await saveSignersStep(envelopeId, current);
    if (!saved.ok) return { ok: false, part: "recipients", message: saved.error };
    const applied = applySavedRecipientIds(current, saved.ids);
    const placed = saved.placed ?? [];
    current = { ...current, ...applied, fields: [...applied.fields, ...placed] };
    store.setState((previous) => {
      const next = applySavedRecipientIds(previous, saved.ids);
      return { ...previous, ...next, fields: [...next.fields, ...placed] };
    });
    // Fields of a signer who was removed are no longer stored with the draft.
    store.markSaved({
      signers: applied.signers,
      copyTo: applied.copyTo,
      order: current.order,
      fields: [...deps.saved.fields.filter((field) => applied.signers.some((signer) => signer.id === field.signerId)), ...placed],
    });
  }
  if (parts.fields || force.fields) {
    // Fields follow the signers' new ids, so they are saved after the signers.
    const ok = await deps.persistFields(envelopeId, current.fields);
    if (!ok) return { ok: false, part: "fields", message: null };
  }
  if (parts.delivery || force.delivery) {
    const saved = await saveDeliveryAction({
      envelopeId,
      signingOrder: current.order,
      recipients: recipientInputs(current.signers, current.copyTo, current.delivery.access),
      delivery: current.delivery,
    });
    if (!saved.ok) return { ok: false, part: "delivery", message: formSummaryText(saved, []) || saved.error };
    store.markSaved({ signers: current.signers, copyTo: current.copyTo, order: current.order, delivery: current.delivery });
  }
  return { ok: true, envelopeId };
}
