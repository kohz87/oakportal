import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { documentIdSchema } from "./schemas";
import { setVaultDeleted } from "./set-vault-deleted";

// Takes a document back out of the bin.
export async function restoreVaultDocument(ctx: Ctx, input: unknown): Promise<{ documentId: string }> {
  const valid = parseOrThrow(documentIdSchema, input);
  return setVaultDeleted(ctx, valid.documentId, false, null);
}
