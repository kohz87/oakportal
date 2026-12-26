import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import { offeredTo } from "@/lib/templates/party/offered-to";
import type { Party } from "@/lib/templates/party/party-types";
import { loadCompanyParties } from "./load-company-parties";

// Everybody on the company's record, once each with their posts in words: whom "Add person" offers first, whatever posts a list is for. Empty for a document without a
// company, and for somebody who may not read companies.
export async function loadCompanyPeople(ctx: Ctx, companyId: string | null): Promise<Party[]> {
  if (!companyId || !(await hasPermission(ctx, "companies", "read"))) return [];
  try {
    return offeredTo(await loadCompanyParties(ctx, companyId)).map((party) => ({ ...party, roles: party.roles.map(formatOfficerRole) }));
  } catch (err) {
    if (err instanceof NotFoundError) return [];
    throw err;
  }
}
