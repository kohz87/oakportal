"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDateTime } from "@/lib/time/format";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { savePartialDraft } from "@/server/templates/save-partial-draft";
import { updatePartial } from "@/server/templates/update-partial";
import { actionErrorState } from "../../../_lib/action-error-state";
import { parseJsonField } from "../../../_lib/parse-json-field";
import type { TemplateActionState } from "../../../_lib/template-action-state";
import type { SectionValues } from "../_lib/section-values";

const OLD_PAGE = "This page is out of date. Reload it and try again.";
const seenSchema = z.object({ version: z.number(OLD_PAGE).int(OLD_PAGE).min(1, OLD_PAGE), draftSavedAt: z.string().max(40).nullable() }, OLD_PAGE);

export type SaveSectionInput = { id: string; intent: "draft" | "publish"; values: SectionValues; seen: { version: number; draftSavedAt: string | null } };

// Publishes a section of the library (templates have the new words from then on), or with intent "draft" only keeps an unpublished draft.
export async function saveSectionAction({ id, intent, values, seen: given }: SaveSectionInput): Promise<TemplateActionState> {
  try {
    const ctx = await requireCtx();
    const seen = parseOrThrow(seenSchema, given);
    const { name, label, category, description, header, settings, contentJson } = values;
    const input = { name, displayName: label, category, description, header: header ?? undefined, settings, contentJson: parseJsonField(contentJson) };
    if (intent === "draft") {
      const draft = await savePartialDraft(ctx, id, input, seen);
      revalidatePath("/setup/sections/" + id);
      return { ok: true, saved: "draft", savedAt: formatDateTime(new Date()), seen: { version: seen.version, draftSavedAt: draft.updatedAt.toISOString() } };
    }
    const { value } = await updatePartial(ctx, id, input, seen);
    revalidatePath("/setup/sections");
    revalidatePath("/setup/sections/" + id);
    return { ok: true, savedAt: formatDateTime(new Date()), seen: { version: value.version, draftSavedAt: null } };
  } catch (err) {
    const state = actionErrorState(err);
    return { ...state, error: Object.values(state.fieldErrors ?? {}).flat()[0] ?? state.error };
  }
}
