"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { SetupPlanCounts } from "@/server/client-services/plan-counts-match";
import { setupServiceDeadlines } from "@/server/client-services/setup-service-deadlines";
import type { ActionResult } from "../../_shared/action-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";
import type { SetupOutcome } from "../_lib/setup-outcome-text";

// The panel's "Set up deadlines for this service" after the person confirmed: adds the service's deadlines and links the client's existing ones.
// expected is the counts the preview showed; if the plan has changed since, nothing is applied.
export async function setupServiceDeadlinesAction(serviceId: string, expected: SetupPlanCounts): Promise<ActionResult<{ outcome: SetupOutcome }>> {
  let outcome: SetupOutcome;
  try {
    const ctx = await requireCtx();
    const result = await setupServiceDeadlines(ctx, { serviceId, expected });
    outcome = { created: result.created, linked: result.linked, rulesAttached: result.rulesAttached, redated: result.redated, cancelled: result.cancelled };
  } catch (err) {
    return mapActionError(err);
  }
  revalidateWork();
  revalidatePath("/companies", "layout");
  return { ok: true, outcome };
}
