"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { undoSamePerson } from "@/server/companies/same-person/undo-same-person";
import type { ActionResult } from "../action-result";
import { mapActionError } from "../map-action-error";

// Takes back "Yes, one person". Rights, checks and history are the service's.
export async function undoSamePersonAction(input: { companyId: string; joinId: string }): Promise<ActionResult> {
  try {
    await undoSamePerson(await requireCtx(), input);
    revalidatePath("/companies", "layout");
    revalidatePath("/contacts", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
