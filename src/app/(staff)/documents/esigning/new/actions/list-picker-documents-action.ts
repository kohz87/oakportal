"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { Paged } from "@/lib/paging/slice-page";
import type { PickerDocument } from "../_lib/picker-types";
import { loadPickerDocumentsPage } from "../_data/load-picker-documents-page";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// One page of the vault or generated documents for the step 1 picker. Read only, so nothing is revalidated.
export async function listPickerDocumentsAction(input: unknown): Promise<ActionResult<{ documents: Paged<PickerDocument> }>> {
  try {
    return { ok: true, documents: await loadPickerDocumentsPage(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
