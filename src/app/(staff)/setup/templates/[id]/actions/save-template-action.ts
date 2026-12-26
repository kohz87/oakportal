"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { deadRefsNote } from "@/lib/templates/sections/dead-refs-note";
import { formatDateTime } from "@/lib/time/format";
import { automationsLosingResolutions } from "@/server/templates/automations-losing-resolutions";
import { updateTemplate } from "@/server/templates/update-template";
import { actionErrorState } from "../../../_lib/action-error-state";
import { parseJsonField } from "../../../_lib/parse-json-field";
import { readSeenVersion } from "../../../_lib/read-seen-version";
import type { TemplateActionState } from "../../../_lib/template-action-state";
import type { TemplateValues } from "../_lib/template-values";

// Publishes a template: its details and its text, whose sections hold everything it prints, as the next version. contentJson is "" when the text was not touched. Refused when someone else has
// published since the page opened. Without sure it asks first when automations would stop by it. The result says when a reference points to a deleted section.
export async function saveTemplateAction({ id, seenVersion, contentJson, sure = false, ...details }: TemplateValues & { id: string; seenVersion: number; contentJson: string; sure?: boolean }): Promise<TemplateActionState> {
  let version: number;
  let note: string | null;
  try {
    const ctx = await requireCtx();
    const doc = parseJsonField(contentJson);
    const losing = !sure && isTiptapNode(doc) ? await automationsLosingResolutions(ctx, id, doc) : [];
    if (losing.length > 0) return { ok: false, error: "Nothing was published. Automations that give this template its resolutions would stop.", losing };
    const { value } = await updateTemplate(ctx, id, { ...details, contentJson: doc }, readSeenVersion(seenVersion), { allSections: true });
    version = value.version;
    note = isTiptapNode(value.contentJson) ? deadRefsNote(value.contentJson) : null;
  } catch (err) {
    return actionErrorState(err);
  }
  revalidatePath("/setup/templates");
  revalidatePath("/setup/templates/" + id);
  return { ok: true, savedAt: formatDateTime(new Date()), seen: { version, draftSavedAt: null }, ...(note ? { note } : {}) };
}
