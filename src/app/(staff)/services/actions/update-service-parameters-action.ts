"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { ValidationError } from "@/lib/errors";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { updateServiceParameters } from "@/server/client-services/update-service-parameters";
import { loadRuleParameters } from "@/server/catalog/load-rule-parameters";
import type { ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { isProposalResult } from "../../_shared/is-proposal-result";
import { mapActionError } from "../../_shared/map-action-error";
import { readParameterValues } from "./read-parameter-values";
import { revalidateWork } from "../../_shared/revalidate-work";

// Saves the filled-in parameters of one rule, then regenerates cycles so a rule that became applicable adds its deadlines.
export async function updateServiceParametersAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await requireCtx();
    const clientServiceId = formText(formData, "clientServiceId") ?? "";
    const ruleId = formText(formData, "ruleId") ?? "";
    const definitions = await loadRuleParameters(ctx, ruleId);
    const parameterValues = readParameterValues(formData, definitions);
    if (Object.keys(parameterValues).length === 0) {
      throw new ValidationError("Enter at least one parameter.", { _form: ["Enter at least one parameter."] });
    }
    const saved = await updateServiceParameters(ctx, { clientServiceId, ruleId, parameterValues });
    if (isProposalResult(saved)) {
      return { ok: false, error: "This change was sent for approval instead of being applied.", fieldErrors: {} };
    }
    try {
      await generateServiceCycles(ctx, { clientServiceId });
    } catch (err) {
      const failure = mapActionError(err);
      revalidateWork();
      return { ok: false, error: "The parameters were saved, but deadlines were not regenerated. " + failure.error, fieldErrors: {} };
    }
  } catch (err) {
    return mapActionError(err);
  }
  revalidateWork();
  return { ok: true };
}
