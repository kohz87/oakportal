import { compareOfficerRole } from "@/lib/contacts/compare-officer-role";
import { groupSamePerson } from "@/lib/contacts/group-same-person";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { withPersonKeys } from "@/server/contacts/with-person-keys";

// The current officers of a company, one group per person (groupSamePerson), so someone with several posts is listed once. Each group holds the officer
// record ids, in the usual officer order: the first is the post the person is added with.
export async function listOfficerGroups(ctx: Ctx, companyId: string): Promise<string[][]> {
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const company = await db.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const officers = await db.companyOfficer.findMany({
    where: { companyId, ...inOfficeWhere() },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, role: true, contactId: true, idNumberHash: true, idNumberPrefix: true, idNumberLast4: true },
  });
  const inOrder = [...officers].sort((a, b) => compareOfficerRole(a.role, b.role));
  return groupSamePerson(await withPersonKeys(db, inOrder))
    .sort((a, b) => a[0]!.name.localeCompare(b[0]!.name))
    .map((group) => group.map((officer) => officer.id));
}
