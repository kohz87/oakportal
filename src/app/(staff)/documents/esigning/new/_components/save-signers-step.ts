import { formSummaryText } from "../../../../_shared/form-summary-text";
import { saveSignersAction } from "../actions/save-signers-action";
import { recipientInputs } from "../_lib/payload-inputs";
import type { WizardState } from "../_lib/wizard-types";

// Saves the signers and CC copies of step 2. Returns the saved ids in the order they were sent.
export async function saveSignersStep(
  envelopeId: string,
  state: WizardState,
): Promise<{ ok: true; ids: string[] } | { ok: false; error: string }> {
  const result = await saveSignersAction({
    envelopeId,
    signingOrder: state.order,
    recipients: recipientInputs(state.signers, state.copyTo, state.delivery.access),
  });
  if (!result.ok) return { ok: false, error: formSummaryText(result, []) || result.error };
  return { ok: true, ids: result.recipients.map((recipient) => recipient.id) };
}
