"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { listVaultContactOptions } from "@/server/vault/list-vault-contact-options";

// Type-to-search for the contact picker: live contacts whose name contains the text (the first 200 alphabetically),
// limited to one company's contacts when the document has a company.
export async function searchVaultContactsAction(q: string, companyId: string | null = null): Promise<{ id: string; fullName: string }[]> {
  try {
    return await listVaultContactOptions(await requireCtx(), { q: String(q).slice(0, 100), companyId: companyId ? String(companyId).slice(0, 64) : null });
  } catch {
    return [];
  }
}
