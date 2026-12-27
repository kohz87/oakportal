"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { undoSamePerson, type SamePersonParted } from "@/server/companies/same-person/undo-same-person";
import type { ActionResult } from "../action-result";
import { mapActionError } from "../map-action-error";

// Takes back "Yes, one person". Rights, checks and history are the service's.
export async function undoSamePersonAction(input: { companyId: string; joinId: string }): Promise<ActionResult<{ parted: SamePersonParted }>> {
  try {
    const parted = await undoSamePerson(await requireCtx(), input);
    revalidatePath("/companies", "layout");
    revalidatePath("/contacts", "layout");
    return { ok: true, parted };
  } catch (err) {
    return mapActionError(err);
  }
}
