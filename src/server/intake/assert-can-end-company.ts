import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { isTerminalCompanyStatus } from "@/server/companies/terminal-company-status";
import { buildCompanyProfilePatch } from "./appliers/build-company-profile-patch";
import type { FieldForApply } from "./appliers/intake-applier";

const OPEN_REQUEST_STATUSES = ["REQUEST_PENDING", "REQUEST_IN_PROGRESS", "REQUEST_WAITING_CLIENT"] as const;

// When accepted fields move a company into a terminal status (struck off, dissolved...), updateCompany cancels its open
// requests and pauses its active services. Checked before any applier runs, so the approver is refused for the whole item
// with a plain message instead of the other fields applying and only the profile failing. Same needs as the company service.
export async function assertCanEndCompany(ctx: Ctx, companyId: string | null, accepted: readonly FieldForApply[]): Promise<void> {
  if (!companyId) return;
  const status = buildCompanyProfilePatch(accepted).status;
  if (typeof status !== "string" || !isTerminalCompanyStatus(status)) return;
  const scoped = getScopedDb(ctx);
  const company = await scoped.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { status: true } });
  if (!company || isTerminalCompanyStatus(company.status)) return;
  const requests = await scoped.clientRequest.count({ where: { companyId, status: { in: [...OPEN_REQUEST_STATUSES] } } });
  if (requests > 0 && !(await hasPermission(ctx, "vault", "update"))) {
    throw new PermissionError("Nothing was applied. This change ends the company, which cancels its open document requests and needs the document request update permission.");
  }
  const services = await scoped.clientService.count({ where: { companyId, status: "ACTIVE", deletedAt: null } });
  if (services > 0 && !(await hasPermission(ctx, "services", "update"))) {
    throw new PermissionError("Nothing was applied. This change ends the company, which pauses its active services and needs the services update permission.");
  }
}
