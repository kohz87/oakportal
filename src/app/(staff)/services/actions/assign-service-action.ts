"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import type { ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { isProposalResult } from "../../_shared/is-proposal-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";

const PENDING = "This change was sent for approval instead of being applied.";

// Starts a service from a variant, then generates its cycles and deadlines. If the second step fails the service
// still exists, so the message says so and a retry is not needed.
export async function assignServiceAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const year = formText(formData, "engagementStartYearOfAssessment");
  try {
    const ctx = await requireCtx();
    const assigned = await assignServiceVariant(ctx, {
      companyId: formText(formData, "companyId") ?? "",
      serviceVariantId: formText(formData, "serviceVariantId") ?? "",
      startDate: formText(formData, "startDate") ?? "",
      engagementStartYearOfAssessment: year ? Number(year) : null,
    });
    if (isProposalResult(assigned)) return { ok: false, error: PENDING, fieldErrors: {} };
    if (!("service" in assigned)) return { ok: false, error: PENDING, fieldErrors: {} };
    try {
      await generateServiceCycles(ctx, { clientServiceId: assigned.service.id });
    } catch (err) {
      const failure = mapActionError(err);
      revalidateWork();
      return { ok: false, error: "The service was added, but its deadlines were not generated. " + failure.error, fieldErrors: {} };
    }
  } catch (err) {
    return mapActionError(err);
  }
  revalidateWork();
  return { ok: true };
}
