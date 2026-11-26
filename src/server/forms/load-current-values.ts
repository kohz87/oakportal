import type { Ctx } from "@/lib/ctx/types";
import { loadCompanyCurrentValues } from "./load-company-current-values";
import { loadContactCurrentValues } from "./load-contact-current-values";
import type { MappingTarget } from "./mapping-targets";

// The current record values for the mapped targets. Each target reads from the company or the contact it belongs to.
export async function loadCurrentValues(
  ctx: Ctx,
  links: { companyId: string | null; contactId: string | null },
  targets: readonly MappingTarget[],
): Promise<Partial<Record<MappingTarget, unknown>>> {
  const companyTargets = targets.filter((target) => target.startsWith("company."));
  const contactTargets = targets.filter((target) => target.startsWith("contact."));
  const company = links.companyId && companyTargets.length > 0 ? await loadCompanyCurrentValues(ctx, links.companyId, companyTargets) : {};
  const contact = links.contactId && contactTargets.length > 0 ? await loadContactCurrentValues(ctx, links.contactId, contactTargets) : {};
  return { ...company, ...contact };
}
