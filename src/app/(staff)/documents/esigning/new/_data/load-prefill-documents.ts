import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import type { PrefillRows } from "../_lib/picker-types";
import { toGeneratedPickerDocuments } from "./to-generated-picker-documents";
import { toVaultPickerDocument } from "./to-vault-picker-document";

const idSchema = z.string().trim().min(1).max(64);

// The one document a link names (?doc= for the vault, ?generated= for generated), read by its ID so it is found even when it is not on the first
// page of the picker. The vault one wins when both are named. A missing or malformed ID reads nothing and no query is run.
export async function loadPrefillDocuments(ctx: Ctx, vaultId: string | undefined, generatedId: string | undefined): Promise<PrefillRows> {
  const vault = idSchema.safeParse(vaultId);
  if (vault.success) {
    const listing = await listVaultDocuments(ctx, { ids: [vault.data], limit: 1 });
    return { vault: listing.rows.map(toVaultPickerDocument), generated: [] };
  }
  const generated = idSchema.safeParse(generatedId);
  if (generated.success) {
    const rows = await listGeneratedDocuments(ctx, { ids: [generated.data] });
    return { vault: [], generated: await toGeneratedPickerDocuments(ctx, rows) };
  }
  return { vault: [], generated: [] };
}
