"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { formText } from "@/app/(staff)/_shared/form-text";
import { missingFieldName } from "@/lib/templates/fields/missing-field-name";
import { leftBlankText } from "@/app/(staff)/documents/generate/_lib/left-blank-text";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { revalidateAgreement } from "@/app/(staff)/money/agreements/_lib/revalidate-agreement";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";

// Renders the engagement letter from the current draft. The result lists any letter placeholders still empty, what else to know about it, and who joined
// the company and is not in it (joined); with addJoined they are put in.
export async function generateLetterAction(_previous: unknown, formData: FormData): Promise<ActionResult<{ missing: string[]; notes: string[]; joined: string[] }>> {
  const agreementId = formText(formData, "agreementId") ?? "";
  try {
    const ctx = await requireCtx();
    const result = await generateEngagementLetter(ctx, { agreementId, addJoined: formText(formData, "addJoined") !== undefined });
    revalidateAgreement(agreementId);
    return { ok: true, missing: [...new Set(result.missing.map((key) => missingFieldName(key, result.names)))], notes: [result.blank.length > 0 ? "Left blank: " + leftBlankText(result.blank, result.names) + "." : "", result.people, result.message].filter(Boolean), joined: result.joined };
  } catch (err) {
    return mapActionError(err);
  }
}
