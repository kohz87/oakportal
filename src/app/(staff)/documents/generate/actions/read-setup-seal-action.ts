"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { CompanySeal, DocumentSeal } from "@/lib/seal/document-seal";
import { readSetupSeal } from "@/server/generation/signing/read-setup-seal";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

export interface SetupSealInput {
  companyId: string;
  documents: { id: string; title: string; version: number; shown: string | null; word: DocumentSeal | null; ids: Record<string, string> }[];
}

// The seal of one company's documents as the page shows them, and of who signs them.
export async function readSetupSealAction(input: SetupSealInput): Promise<ActionResult<{ seal: CompanySeal }>> {
  try {
    return { ok: true, seal: await readSetupSeal(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
