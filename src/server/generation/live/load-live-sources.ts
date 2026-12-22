import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { NotFoundError } from "@/lib/errors";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { listCompanyFees } from "../sources/list-company-fees";
import { listCompanyPeople } from "../sources/list-company-people";

// What the document's own company offers for its person and fee questions: its people as they are today, and its fees for someone who may see
// them. Null when the document asks neither, has no company any more, or the person may not read companies: they type the answer then.
export async function loadLiveSources(ctx: Ctx, input: { companyId: string | null; state: LiveState }): Promise<CompanySource | null> {
  const types = new Set(Object.values(input.state.fields).map((field) => field.type));
  const { companyId } = input;
  if (!companyId || !(types.has("person") || types.has("fee")) || !(await hasPermission(ctx, "companies", "read"))) return null;
  try {
    const listed = await listCompanyPeople(ctx, companyId);
    const fees = types.has("fee") ? await listCompanyFees(ctx, companyId) : null;
    return { companyId, ...listed, fees: fees && fees.map(({ id, label, service, family, fixed }) => ({ id, label, service, family, fixed })) };
  } catch (err) {
    if (err instanceof NotFoundError) return null;
    throw err;
  }
}
