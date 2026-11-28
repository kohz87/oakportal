import type { Ctx } from "@/lib/ctx/types";
import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { VAULT_CONTACT_OPTION_CAP } from "./option-cap";

// Live contacts (merged-away ones are soft-deleted and left out) for the contact picker of a document, alphabetical.
// Without a search it lists the first VAULT_CONTACT_OPTION_CAP; with q it finds by name beyond them.
export async function listVaultContactOptions(ctx: Ctx, options: { q?: string } = {}): Promise<{ id: string; fullName: string }[]> {
  await requirePermission(ctx, "vault", "read");
  const q = (options.q ?? "").trim().slice(0, 100);
  return getScopedDb(ctx).contact.findMany({
    where: { deletedAt: null, ...(q ? { fullName: { contains: escapeLike(q), mode: "insensitive" as const } } : {}) },
    orderBy: [{ fullName: "asc" }, { id: "asc" }],
    take: VAULT_CONTACT_OPTION_CAP,
    select: { id: true, fullName: true },
  });
}
