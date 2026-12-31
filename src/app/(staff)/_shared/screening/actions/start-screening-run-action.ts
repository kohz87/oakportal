"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { requireCtx } from "@/lib/auth/require-ctx";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import { runScreeningQueue } from "@/server/screening/run/run-screening-queue";
import { startScreeningRun } from "@/server/screening/start-screening-run";
import type { ActionResult, ActionState } from "../../action-result";
import { mapActionError } from "../../map-action-error";

// Queues the check and returns at once; the check itself runs after the reply. If this process ends before it, the job of the next minute takes it.
export async function startScreeningRunAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const [companyId, contactId] = ["companyId", "contactId"].map((name) => String(formData.get(name) ?? ""));
  try {
    await startScreeningRun(await requireCtx(), { target: companyId ? { companyId } : { contactId }, keys: formData.getAll("keys").map(String), fuzzy: formData.get("fuzzy") === "on" });
  } catch (err) {
    return mapActionError(err);
  }
  after(() => runScreeningQueue().catch((err) => logger.warn("The Sentroweb queue could not run", { error: errorMessage(err) })));
  revalidatePath(companyId ? "/companies/" + companyId : "/contacts/" + contactId);
  return { ok: true };
}
