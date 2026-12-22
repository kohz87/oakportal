import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { liveCompanyId } from "./live-company-id";

// The live company the settings name, or null when none is found or it is not a single clear answer. Only the one source the settings name
// is used (no fallback to another company, which could be the wrong one).
export async function resolveRunCompany(
  ctx: Ctx,
  input: { companyFrom: string; submissionCompanyId: string | null; contactId: string | null; answers: Record<string, unknown> },
): Promise<string | null> {
  const scoped = getScopedDb(ctx);
  if (input.companyFrom === "draft") {
    return input.submissionCompanyId ? liveCompanyId(ctx, input.submissionCompanyId) : null;
  }
  if (input.companyFrom === "contact") {
    if (!input.contactId) return null;
    const links = await scoped.companyContact.findMany({ where: { contactId: input.contactId, deletedAt: null }, select: { companyId: true } });
    const companyIds = [...new Set(links.map((link) => link.companyId))];
    return companyIds.length === 1 ? liveCompanyId(ctx, companyIds[0]!) : null;
  }
  const key = input.companyFrom.slice("answer:".length);
  const raw = input.answers[key];
  const uen = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  if (uen === "") return null;
  const company = await scoped.company.findFirst({ where: { uen, deletedAt: null }, select: { id: true } });
  return company?.id ?? null;
}
