"use server";

import { z } from "zod";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { SectionDecision } from "@/lib/templates/sections/decide-sections";
import { sectionAttrsSchema } from "@/lib/templates/sections/oak-node-schemas";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { decidePreviewSections } from "@/server/templates/decide-preview-sections";
import { actionErrorState } from "../../../_lib/action-error-state";

// Which sections of the template on screen print for the sample company before anything is ticked by hand.
export async function decidePreviewSectionsAction(sections: unknown): Promise<{ ok: true; decisions: SectionDecision[] } | { ok: false; error: string }> {
  try {
    const ctx = await requireCtx();
    return { ok: true, decisions: await decidePreviewSections(ctx, parseOrThrow(z.array(sectionAttrsSchema).max(1000), sections)) };
  } catch (err) {
    return { ok: false, error: actionErrorState(err).error ?? "The preview could not be made." };
  }
}
