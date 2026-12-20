// How many files the posted draft already keeps for each file question (nothing without a live draft). A question that takes
// several files uses it to stop at its limit.
import type { Ctx } from "@/lib/ctx/types";
import { draftIdFromForm } from "./draft-id-from-form";
import type { FormPostTarget } from "./form-post-target";
import { loadDraftUploads } from "./load-draft-uploads";

export async function keptFileCounts(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<Record<string, number>> {
  const draftId = await draftIdFromForm(form, target);
  if (draftId === null) return {};
  const counts: Record<string, number> = {};
  for (const upload of await loadDraftUploads(ctx, draftId)) counts[upload.fieldKey] = (counts[upload.fieldKey] ?? 0) + 1;
  return counts;
}
