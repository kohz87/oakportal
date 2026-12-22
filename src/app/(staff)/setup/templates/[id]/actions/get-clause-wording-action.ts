"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { getClauseWording } from "@/server/templates/compose/get-clause-wording";
import { actionErrorState } from "../../../_lib/action-error-state";

// Gives the editor the wording of a standard clause, for "Make my own copy". Nothing is stored: the copy is saved with the template.
export async function getClauseWordingAction(name: string): Promise<{ doc: TiptapNode } | { error: string }> {
  try {
    return { doc: await getClauseWording(await requireCtx(), String(name)) };
  } catch (err) {
    return { error: actionErrorState(err).error ?? "The clause could not be copied." };
  }
}
