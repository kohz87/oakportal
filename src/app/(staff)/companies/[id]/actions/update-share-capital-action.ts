"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { saveShareCapitalLine } from "@/server/companies/save-share-capital-line";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { readCapitalInput } from "../../_lib/read-capital-input";
import { revalidateCompany } from "./revalidate-company";

// Saves the shares and the amount of one share capital line from the card's Edit dialog (or adds the first line of a company
// without any). The line is saved by its id and keeps its class, currency and flags; nothing else on the company changes.
export async function updateShareCapitalAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  const input = readCapitalInput(formData);
  if (!input) {
    const message = "Enter the amount and the issued shares.";
    return { ok: false, error: message, fieldErrors: { "paidUpCapital.totalValueCents": [message] } };
  }
  try {
    const ctx = await requireCtx();
    await saveShareCapitalLine(ctx, { companyId, shareCapitalId: input.shareCapitalId, numberOfShares: input.numberOfShares, totalValueCents: input.totalValueCents });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
