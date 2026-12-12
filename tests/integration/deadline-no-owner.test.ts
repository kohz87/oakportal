import "./load-test-env";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { createCompany } from "@/server/companies/create-company";
import { getDeadlineMatrix } from "@/server/deadlines/get-deadline-matrix";
import { getDeadlineWorkload } from "@/server/deadlines/get-deadline-workload";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    { key: "FILE", label: "File", dueDate: input.periodEnd, statutoryDueDate: input.periodEnd, milestones: [{ key: "FILE", label: "File", date: input.periodEnd }] },
  ]),
}));

const GRANTS: [string, PermissionAction][] = [
  ["companies", "CREATE"], ["companies", "READ"], ["services", "CREATE"], ["services", "READ"], ["deadlines", "CREATE"], ["deadlines", "READ"], ["deadlines", "UPDATE"],
];

describe("the No owner filter counts the deadlines with neither a monitoring owner nor a client owner", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("lists, totals and groups the unassigned deadline, and not the owned ones", async () => {
    const ws = await makeWorkspace("dl-noowner");
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const catalog = await makeServiceCatalog(ws.id);

    // Two clients with one service each: A has no client owner, B has one.
    const companyA = await createCompany(ctx, { uen: "202699011K", name: "Seabright Trading" });
    const companyB = await createCompany(ctx, { uen: "202699012M", name: "Palm Court Services" });
    const firstOf = async (companyId: string) => {
      const assigned = await assignServiceVariant(ctx, { companyId, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 } });
      const service = (assigned as { service: { id: string } }).service;
      await generateServiceCycles(ctx, { clientServiceId: service.id });
      const first = await db.deadlineOccurrence.findFirstOrThrow({ where: { workspaceId: ws.id, clientServiceId: service.id } });
      await db.deadlineOccurrence.deleteMany({ where: { workspaceId: ws.id, clientServiceId: service.id, id: { not: first.id } } });
      return first;
    };
    const firstA = await firstOf(companyA.id);
    const firstB = await firstOf(companyB.id);

    await db.company.update({ where: { id: companyA.id }, data: { ownerUserId: null } });
    await db.company.update({ where: { id: companyB.id }, data: { ownerUserId: user.id } });
    await db.deadlineOccurrence.update({ where: { id: firstA.id }, data: { monitoringOwnerId: null } });
    await db.deadlineOccurrence.update({ where: { id: firstB.id }, data: { monitoringOwnerId: null } });
    // A second deadline for client A, owned by a monitoring owner.
    await db.deadlineOccurrence.create({
      data: {
        workspaceId: ws.id,
        companyId: companyA.id,
        clientServiceId: firstA.clientServiceId,
        cycleId: firstA.cycleId,
        ruleVersionId: firstA.ruleVersionId,
        deadlineType: firstA.deadlineType,
        operativeDueDate: firstA.operativeDueDate,
        calculatedDueDate: firstA.calculatedDueDate,
        milestoneKey: "owned-1",
        monitoringOwnerId: user.id,
      },
    });

    // So: A-first has no owner; A-second is owned by a monitoring owner; B-first by a client owner.
    const unassigned = await listDeadlines(ctx, { status: ["OPEN"], ownerId: "none" });
    expect(unassigned.total).toBe(1);
    expect(unassigned.rows[0]?.id).toBe(firstA.id);
    expect(unassigned.rows[0]?.ownerId).toBeNull();

    const owned = await listDeadlines(ctx, { status: ["OPEN"], ownerId: user.id });
    expect(owned.total).toBe(2);

    const workload = await getDeadlineWorkload(ctx, {});
    const unassignedRow = workload.owners.find((owner) => owner.ownerId === null);
    expect(unassignedRow?.open).toBe(unassigned.total);

    const noOwnerWorkload = await getDeadlineWorkload(ctx, { ownerId: "none" });
    expect(noOwnerWorkload.owners).toHaveLength(1);
    expect(noOwnerWorkload.owners[0]?.ownerId).toBeNull();
    expect(noOwnerWorkload.owners[0]?.open).toBe(1);

    const matrix = await getDeadlineMatrix(ctx, { ownerId: "none" });
    expect(matrix.companies.map((company) => company.id)).toEqual([companyA.id]);
  });
});
