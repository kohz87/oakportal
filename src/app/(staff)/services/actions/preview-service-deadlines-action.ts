"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { previewServiceDeadlineSetup, type ServiceDeadlineSetupPreview } from "@/server/client-services/preview-service-deadline-setup";
import type { ActionResult } from "../../_shared/action-result";
import { mapActionError } from "../../_shared/map-action-error";

// What setting up a service's deadlines would do, for the confirm dialog. Writes nothing.
export async function previewServiceDeadlinesAction(serviceId: string): Promise<ActionResult<{ preview: ServiceDeadlineSetupPreview }>> {
  try {
    const ctx = await requireCtx();
    return { ok: true, preview: await previewServiceDeadlineSetup(ctx, { serviceId }) };
  } catch (err) {
    return mapActionError(err);
  }
}
