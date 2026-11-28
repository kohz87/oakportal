import "./load-test-env";
import { describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { reconcileServiceDeadlines } from "@/server/client-services/reconcile-service-deadlines";
import { createCompany } from "@/server/companies/create-company";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Write services return a Proposal for agent callers; these tests always run as a person.
function written<T>(p: Promise<T>): Promise<Exclude<T, { changes: unknown } | { kind: "proposed" }>> {
  return p as Promise<Exclude<T, { changes: unknown } | { kind: "proposed" }>>;
}

// The date engine is mocked: each occurrence is due on its period end, so the expected dates are known.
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
  ["companies", "CREATE"],
  ["services", "CREATE"],
  ["services", "READ"],
  ["deadlines", "CREATE"],
  ["deadlines", "READ"],
  ["deadlines", "UPDATE"],
];

// A company with one annual service. The service's deadlines are reconciled by the code under test.
async function fixture(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const company = await createCompany(ctx, { uen: "202699101M", name: "Kopi Lane Holdings" });
  const catalog = await makeServiceCatalog(ws.id);
  const { service } = await written(
    assignServiceVariant(ctx, {
      companyId: company.id,
      serviceVariantId: catalog.variant.id,
      startDate: "2026-01-01",
      parameterValues: { ya: 2026 },
    }),
  );
  return { ws, ctx, service };
}

describe("reconcileServiceDeadlines", () => {
  it("adds the planned deadlines once, then adds nothing on a second run", async () => {
    const { ctx, service } = await fixture("rec-add");
    await reconcileServiceDeadlines(ctx, { clientServiceId: service.id });
    const deadlines = await db.deadlineOccurrence.findMany({ where: { clientServiceId: service.id } });
    expect(deadlines.length).toBeGreaterThan(0);
    expect(deadlines.every((d) => d.status === "OPEN")).toBe(true);

    const second = await reconcileServiceDeadlines(ctx, { clientServiceId: service.id });
    expect(second).toMatchObject({ created: 0, redated: 0, cancelled: 0 });
  });

  it("re-dates an open deadline to the planned date and keeps a manual operative override", async () => {
    const { ctx, service } = await fixture("rec-redate");
    await reconcileServiceDeadlines(ctx, { clientServiceId: service.id });
    const target = await db.deadlineOccurrence.findFirstOrThrow({ where: { clientServiceId: service.id, status: "OPEN" } });
    const planned = target.calculatedDueDate;
    const override = new Date(Date.UTC(2029, 4, 5));
    await db.deadlineOccurrence.update({
      where: { id: target.id },
      data: { calculatedDueDate: new Date(Date.UTC(2001, 0, 1)), dateOverridden: true, operativeDueDate: override },
    });

    const counts = await reconcileServiceDeadlines(ctx, { clientServiceId: service.id });
    expect(counts.redated).toBeGreaterThanOrEqual(1);
    const after = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: target.id } });
    expect(after.calculatedDueDate.getTime()).toBe(planned.getTime());
    expect(after.operativeDueDate.getTime()).toBe(override.getTime());
  });

  it("cancels open deadlines that are no longer planned and never touches a completed one", async () => {
    const { ctx, service } = await fixture("rec-cancel");
    await reconcileServiceDeadlines(ctx, { clientServiceId: service.id });
    const completed = await db.deadlineOccurrence.findFirstOrThrow({ where: { clientServiceId: service.id } });
    await db.deadlineOccurrence.update({
      where: { id: completed.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
    const openBefore = await db.deadlineOccurrence.count({ where: { clientServiceId: service.id, status: "OPEN" } });

    await db.clientServiceDeadlineRule.updateMany({ where: { clientServiceId: service.id }, data: { enabled: false } });
    const counts = await reconcileServiceDeadlines(ctx, { clientServiceId: service.id });
    expect(counts.cancelled).toBe(openBefore);

    const stillOpen = await db.deadlineOccurrence.count({ where: { clientServiceId: service.id, status: "OPEN" } });
    expect(stillOpen).toBe(0);
    const kept = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: completed.id } });
    expect(kept.status).toBe("COMPLETED");
  });

  it("refuses a caller without deadlines create", async () => {
    const { ws, ctx, service } = await fixture("rec-denied");
    const readerRole = await makeRole(ws.id, [["deadlines", "READ"]]);
    const reader = personCtx(ctx.userId ?? "", ws.id, readerRole.id);
    await expect(reconcileServiceDeadlines(reader, { clientServiceId: service.id })).rejects.toBeInstanceOf(PermissionError);
  });
});
