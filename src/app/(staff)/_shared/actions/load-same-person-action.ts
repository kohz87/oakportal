"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { loadSamePerson, type SamePerson } from "@/server/companies/same-person/load-same-person";
import type { ActionResult } from "../action-result";
import { mapActionError } from "../map-action-error";

// What a company's pages ask about two of its people with one name (loadSamePerson).
export async function loadSamePersonAction(input: { companyId: string }): Promise<ActionResult<{ known: SamePerson }>> {
  try {
    return { ok: true, known: await loadSamePerson(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
