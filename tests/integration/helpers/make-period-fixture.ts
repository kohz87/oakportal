import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { createCompany } from "@/server/companies/create-company";
import { makeMembership } from "./make-membership";
import { makeRole } from "./make-role";
import { makeServiceCatalog } from "./make-service-catalog";
import { makeUser } from "./make-user";
import { makeWorkspace } from "./make-workspace";
import { personCtx } from "./person-ctx";

export const PERIOD_GRANTS: [string, PermissionAction][] = [
  ["companies", "CREATE"],
  ["companies", "READ"],
  ["companies", "UPDATE"],
  ["services", "CREATE"],
  ["services", "READ"],
  ["deadlines", "CREATE"],
  ["deadlines", "READ"],
  ["deadlines", "UPDATE"],
  ["tasks", "CREATE"],
  ["tasks", "READ"],
  ["tasks", "UPDATE"],
];

// A company (Kopi Lane Holdings) with one service whose rule is planned from financial periods (ends 6 months after the period end).
// The service is created but not reconciled: the test calls reconcileServiceDeadlines itself.
export async function makePeriodFixture(
  label: string,
  company: { uen: string; incorporationDate: string; financialYearEndDay: number; financialYearEndMonth: number },
  serviceStart: string,
) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, PERIOD_GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const created = await createCompany(ctx, { name: "Kopi Lane Holdings", ...company });
  const catalog = await makeServiceCatalog(ws.id);
  await db.deadlineMilestoneTemplate.updateMany({
    where: { ruleVersionId: catalog.version.id },
    data: { dateExpression: { kind: "ADD_MONTHS_MONTH_END", source: { kind: "OBLIGATION_PERIOD_END" }, amount: 6 } },
  });
  const assigned = await assignServiceVariant(ctx, {
    companyId: created.id,
    serviceVariantId: catalog.variant.id,
    startDate: serviceStart,
    parameterValues: { ya: 2026 },
  });
  if (!("service" in assigned)) throw new Error("service not created");
  return { ws, ctx, user, company: created, service: assigned.service, catalog };
}
