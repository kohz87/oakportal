import "./load-test-env";
import { describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { createCompany } from "@/server/companies/create-company";
import { waiveDeadline } from "@/server/deadlines/waive-deadline";
import { listRuleImpact } from "@/server/rules/list-rule-impact";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    {
      key: "FILE",
      label: "File",
      dueDate: input.periodEnd,
      statutoryDueDate: input.periodEnd,
      milestones: [{ key: "FILE", label: "File", date: input.periodEnd }],
    },
  ]),
}));

const GRANTS: [string, PermissionAction][] = [
  ["companies", "CREATE"], ["companies", "READ"], ["services", "CREATE"], ["services", "READ"],
  ["deadlines", "CREATE"], ["deadlines", "READ"], ["deadlines", "UPDATE"], ["rules", "READ"],
];

describe("Preview impact", () => {
  it("lists the open deadlines of a rule, counts the closed ones, and needs deadline read access", async () => {
    const ws = await makeWorkspace("rule-impact");
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const company = await createCompany(ctx, { uen: "202699002H", name: "Harbourline Logistics" });
    const catalog = await makeServiceCatalog(ws.id);
    const assigned = (await assignServiceVariant(ctx, {
      companyId: company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 },
    })) as { service: { id: string } };
    await generateServiceCycles(ctx, { clientServiceId: assigned.service.id });
    const all = await db.deadlineOccurrence.findMany({ where: { workspaceId: ws.id }, include: { cycle: true }, orderBy: { operativeDueDate: "asc" } });
    expect(all.length).toBeGreaterThan(1);
    const ruleId = all[0]!.cycle.ruleId;

    const before = await listRuleImpact(ctx, { ruleId });
    expect(before.openCount).toBe(all.length);
    expect(before.closedCount).toBe(0);
    expect(before.rows[0]?.companyName).toBe("Harbourline Logistics");

    await waiveDeadline(ctx, { deadlineId: all[0]!.id, reason: "Not needed this year" });
    const after = await listRuleImpact(ctx, { ruleId });
    expect(after).toMatchObject({ openCount: all.length - 1, closedCount: 1 });
    expect(after.rows.map((row) => row.id)).not.toContain(all[0]!.id);

    const noDeadlines = personCtx(user.id, ws.id, (await makeRole(ws.id, [["rules", "READ"]])).id);
    await expect(listRuleImpact(noDeadlines, { ruleId })).rejects.toBeInstanceOf(PermissionError);
  }, 30_000);
});
