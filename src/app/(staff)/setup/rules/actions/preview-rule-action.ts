"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { previewRuleDates } from "@/server/rules/preview-rule-dates";
import { formatPreviewOccurrences } from "../_lib/format-preview-occurrences";
import type { PreviewData } from "../_lib/preview-cycle";
import type { ActionState } from "../../../_shared/action-result";
import { readFormText } from "../../../_shared/read-form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { readPreviewSample } from "./read-preview-sample";

// Runs the date engine on sample inputs. Nothing is saved. Uses the draft when one is open.
export async function previewRuleAction(_previous: ActionState<PreviewData>, formData: FormData): Promise<ActionState<PreviewData>> {
  const ruleId = readFormText(formData, "ruleId");
  const versionId = readFormText(formData, "versionId");
  try {
    const ctx = await requireCtx();
    const result = await previewRuleDates(ctx, {
      ruleId,
      versionId: versionId === "" ? undefined : versionId,
      sample: readPreviewSample(formData),
    });
    return { ok: true, occurrences: formatPreviewOccurrences(result.occurrences), versionId: result.versionId };
  } catch (err) {
    return mapActionError(err);
  }
}
