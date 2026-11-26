"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { requireCtx } from "@/lib/auth/require-ctx";
import { readConnectorFormValues } from "../_lib/read-connector-form-values";
import { upsertConnector } from "@/server/connectors/upsert-connector";

// Creates or changes a connector from the configure drawer. The form fields are read by type.
export async function saveConnectorAction(_state: ActionState, formData: FormData): Promise<ActionResult<{ connectorId: string }>> {
  try {
    const ctx = await requireCtx();
    const { id, type, values } = readConnectorFormValues(formData);
    const saved = await upsertConnector(ctx, { id, type, values });
    revalidatePath("/setup/connectors");
    return { ok: true, connectorId: saved.id };
  } catch (err) {
    return mapActionError(err);
  }
}
