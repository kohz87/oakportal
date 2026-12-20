import type { Ctx } from "@/lib/ctx/types";
import { formAccessState, type FormAccessState } from "./form-access-state";
import { loadFormRow } from "./load-form-row";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";

// Whether the form is open, closed, or hidden (unknown, unpublished or deleted, which all read as hidden).
export async function formAccessFor(ctx: Ctx, formId: string): Promise<FormAccessState> {
  const row = await loadFormRow(ctx, formId);
  if (!row) return "hidden";
  return formAccessState(
    { status: row.status, deleted: row.deletedAt !== null, settings: readFormSettings(row.settings) },
    new Date(),
  );
}
