"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { listVaultContactOptions } from "@/server/vault/list-vault-contact-options";

// Type-to-search for the contact picker: live contacts whose name contains the text (the first 200 alphabetically).
export async function searchVaultContactsAction(q: string): Promise<{ id: string; fullName: string }[]> {
  try {
    return await listVaultContactOptions(await requireCtx(), { q: String(q).slice(0, 100) });
  } catch {
    return [];
  }
}
