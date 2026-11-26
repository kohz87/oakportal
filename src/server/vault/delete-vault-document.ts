import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { deleteVaultSchema } from "./schemas";
import { setVaultDeleted } from "./set-vault-deleted";

// Moves a document to the bin. Its file and history stay until the bin is emptied.
export async function deleteVaultDocument(ctx: Ctx, input: unknown): Promise<{ documentId: string }> {
  const valid = parseOrThrow(deleteVaultSchema, input);
  return setVaultDeleted(ctx, valid.documentId, true, valid.reason ?? null);
}
