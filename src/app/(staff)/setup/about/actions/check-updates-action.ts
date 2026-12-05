"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { checkUpdatesNow } from "@/server/updates/check-updates-now";
import type { UpdateCheck } from "@/lib/version/update-check-types";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// "Check now" on the About page. It takes nothing from the browser: who is asking comes from the session, and the service
// refuses anyone without the Workspace settings permission. Returns the answer, and whether it came from a new request.
export async function checkUpdatesAction(): Promise<ActionResult<{ check: UpdateCheck | null; fresh: boolean }>> {
  try {
    const ctx = await requireCtx();
    const result = await checkUpdatesNow(ctx);
    revalidatePath("/", "layout");
    return { ok: true, ...result };
  } catch (err) {
    return mapActionError(err);
  }
}
