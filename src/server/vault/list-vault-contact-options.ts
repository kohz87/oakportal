import type { Ctx } from "@/lib/ctx/types";
import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { VAULT_CONTACT_OPTION_CAP } from "./option-cap";

// Live contacts (merged-away ones are soft-deleted and left out) for the contact picker of a document, alphabetical.
// Without a search it lists the first VAULT_CONTACT_OPTION_CAP; with q it finds by name beyond them. With a companyId
// only that company's contacts are listed (a document with a company is linked to its people, not the whole firm's).
export async function listVaultContactOptions(ctx: Ctx, options: { q?: string; companyId?: string | null } = {}): Promise<{ id: string; fullName: string }[]> {
  await requirePermission(ctx, "vault", "read");
  const q = (options.q ?? "").trim().slice(0, 100);
  const scoped = getScopedDb(ctx);
  const inCompany = options.companyId
    ? (await scoped.companyContact.findMany({ where: { companyId: options.companyId, deletedAt: null }, select: { contactId: true } })).map((row) => row.contactId)
    : null;
  return scoped.contact.findMany({
    where: { deletedAt: null, ...(inCompany ? { id: { in: inCompany } } : {}), ...(q ? { fullName: { contains: escapeLike(q), mode: "insensitive" as const } } : {}) },
    orderBy: [{ fullName: "asc" }, { id: "asc" }],
    take: VAULT_CONTACT_OPTION_CAP,
    select: { id: true, fullName: true },
  });
}
