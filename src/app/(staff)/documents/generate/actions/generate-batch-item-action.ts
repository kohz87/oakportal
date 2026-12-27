"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { makeDraftOnce } from "@/server/generation/make-draft-once";
import { loadItemFieldNames } from "@/server/generation/live/load-item-field-names";
import { newerTemplateHelps } from "@/server/generation/sections/newer-template-helps";
import { hideContactKeys } from "@/server/generation/sources/hide-contact-keys";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

export interface GenerateItemInput {
  batchId: string;
  itemId: string;
  /** The document as its page showed it (JSON), when somebody opened it there. */
  shown?: string;
}

// Validates and renders one batch item, once. names: what the fields somebody made are called. A render failure comes back as status FAILED, not as an error. What is missing
// or left blank is told without the details of a contact this person may not see. templateNow: it can't be made from the text its batch was started with, and can from this version, which its template has now.
export async function generateBatchItemAction(
  input: GenerateItemInput,
): Promise<ActionResult<{ status: string; message: string; missing: string[]; blank: string[]; names?: Record<string, string>; needs: string[] }> & { templateNow?: number }> {
  // Said beside why it was not made, and never in place of it.
  const templateNow = async () => {
    const version = await requireCtx().then((ctx) => newerTemplateHelps(ctx, input)).catch(() => null);
    return version === null ? {} : { templateNow: version };
  };
  try {
    const ctx = await requireCtx();
    const result = await makeDraftOnce(ctx, input);
    const hide = (missing: string[]) => hideContactKeys(ctx, { itemId: input.itemId, missing });
    const [missing, blank] = [await hide(result.missing), await hide(result.blank)];
    return { ok: true, status: result.status, message: result.message, needs: result.needs, missing, blank, names: await loadItemFieldNames(ctx, input.itemId, [...missing, ...blank]), ...(result.status === "GENERATED" ? {} : await templateNow()) };
  } catch (err) {
    return { ...mapActionError(err), ...(await templateNow()) };
  }
}

