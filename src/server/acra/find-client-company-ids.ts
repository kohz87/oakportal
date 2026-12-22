import { uenKey } from "@/lib/companies/uen-key";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

// Maps each UEN asked for that already belongs to a live company in the workspace to that company's id (capitals and spaces do not count).
// Without companies:read it returns an empty map, so the ACRA page never shows which UENs are clients.
export async function findClientCompanyIds(ctx: Ctx, uens: readonly string[]): Promise<Map<string, string>> {
  if (uens.length === 0 || !(await hasPermission(ctx, "companies", "read"))) return new Map();
  // The database finds the other capitals; a stored UEN with a space in it is read too, and compared here.
  const found = await getScopedDb(ctx).company.findMany({
    where: { deletedAt: null, OR: [{ uen: { in: [...uens], mode: "insensitive" } }, { uen: { contains: " " } }] },
    select: { id: true, uen: true },
  });
  return new Map(
    uens.flatMap((uen) => {
      const same = found.filter((company) => uenKey(company.uen) === uenKey(uen));
      const company = same.find((one) => one.uen === uen) ?? same[0];
      return company ? [[uen, company.id] as const] : [];
    }),
  );
}
