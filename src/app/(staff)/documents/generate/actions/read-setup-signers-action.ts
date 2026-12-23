"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import { readSetupSigners, type SetupSigners } from "@/server/generation/signing/read-setup-signers";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

export interface SetupSignersInput {
  companyId: string;
  documents: { id: string; name: string; title: string; version: number; shown: string | null; word: DocumentSeal | null; ids: Record<string, string> }[];
}

// Who would sign one company's documents as the page shows them, with the emails from the records.
export async function readSetupSignersAction(input: SetupSignersInput): Promise<ActionResult<SetupSigners>> {
  try {
    return { ok: true, ...(await readSetupSigners(await requireCtx(), input)) };
  } catch (err) {
    return mapActionError(err);
  }
}
