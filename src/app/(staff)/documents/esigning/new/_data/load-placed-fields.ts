import type { Ctx } from "@/lib/ctx/types";
import { toWizardFields } from "../_lib/to-wizard-fields";
import type { WizardField } from "../_lib/wizard-types";
import { loadEnvelopeView } from "./load-envelope-view";

// The boxes the server has just put on a document's signature blocks, for the wizard to add to the ones it shows. Undefined when there are none.
export async function loadPlacedFields(ctx: Ctx, envelopeId: string, ids: readonly string[]): Promise<WizardField[] | undefined> {
  if (ids.length === 0) return undefined;
  const view = await loadEnvelopeView(ctx, envelopeId);
  return toWizardFields(view.fields.filter((field) => ids.includes(field.id)));
}
