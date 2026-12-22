"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { enableAutomation } from "@/server/automations/enable-automation";
import { EnableRefusedError } from "@/server/automations/enable-refused-error";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateAutomations } from "../_lib/revalidate-automations";

export type EnableActionResult = { ok: true } | { ok: false; error: string; problems: string[] };

// Turns an automation on. When it is not ready, the result lists every problem in plain words.
export async function enableAutomationAction(_previous: EnableActionResult | null, formData: FormData): Promise<EnableActionResult> {
  try {
    const ctx = await requireCtx();
    await enableAutomation(ctx, { automationId: formText(formData, "automationId") ?? "" });
    revalidateAutomations();
    return { ok: true };
  } catch (err) {
    if (err instanceof EnableRefusedError) return { ok: false, error: "This automation cannot be turned on yet.", problems: err.problems };
    const failed = mapActionError(err);
    return { ok: false, error: failed.error, problems: [] };
  }
}
