import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { withPersonKeys } from "@/server/contacts/with-person-keys";

export type OfficerChoice = { id: string; key: string; name: string; role: string };

// The people in office who can represent the company or sign for it, each once: id is the post they are chosen by (one of chosen, else a director's before any other), role all their posts in words, key who they are among the
// contacts.
export async function listOfficerChoices(ctx: Ctx, companyId: string, chosen: readonly string[] = []): Promise<OfficerChoice[]> {
  const posts = await getScopedDb(ctx).companyOfficer.findMany({
    where: { companyId, ...inOfficeWhere() },
    select: { id: true, name: true, role: true, contactId: true, idNumberHash: true, idNumberPrefix: true, idNumberLast4: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  const known = await withPersonKeys(getScopedDb(ctx), posts);
  return groupPartyRows(known.map((post) => ({ ...post, source: "officers" as const }))).map(({ key, rows }) => {
    const held = [...rows].sort((a, b) => Number(b.role.includes("DIRECTOR")) - Number(a.role.includes("DIRECTOR")));
    const by = held.find(({ id }) => chosen.includes(id)) ?? held[0]!;
    return { id: by.id, key, name: by.name, role: [...new Set(held.map((post) => formatOfficerRole(post.role)))].join(", ") };
  });
}
