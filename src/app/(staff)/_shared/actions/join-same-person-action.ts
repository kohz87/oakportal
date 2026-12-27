"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { joinSamePerson, type SamePersonJoined } from "@/server/companies/same-person/join-same-person";
import type { ActionResult } from "../action-result";
import { mapActionError } from "../map-action-error";

// "Yes, one person" beside two entries of a company. Rights, checks and history are the service's.
export async function joinSamePersonAction(input: { companyId: string; keys: [string, string] }): Promise<ActionResult<{ joined: SamePersonJoined }>> {
  try {
    const joined = await joinSamePerson(await requireCtx(), input);
    revalidatePath("/companies", "layout");
    revalidatePath("/contacts", "layout");
    return { ok: true, joined };
  } catch (err) {
    return mapActionError(err);
  }
}
