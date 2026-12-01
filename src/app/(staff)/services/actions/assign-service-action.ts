"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import type { ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { isProposed } from "@/lib/proposals/is-proposed";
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
      engagementStartYearOfAssessment: year ? (/^\d+$/.test(year) ? Number(year) : Number.NaN) : null,
    });
    if (isProposed(assigned)) return { ok: false, error: PENDING, fieldErrors: {} };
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
  // The company page lists the company's services too, so it must show the new one when the dialog was opened there.
  revalidatePath("/companies", "layout");
  return { ok: true };
}
