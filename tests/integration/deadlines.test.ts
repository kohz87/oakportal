import "./load-test-env";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, ValidationError } from "@/lib/errors";
import { formatDate } from "@/lib/time/format-date";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { createCompany } from "@/server/companies/create-company";
import { assignDeadlineOwner } from "@/server/deadlines/assign-deadline-owner";
import { closeDeadline } from "@/server/deadlines/close-deadline";
import { countOverdueDeadlines } from "@/server/deadlines/count-overdue-deadlines";
import { getDeadline } from "@/server/deadlines/get-deadline";
import { getDeadlineMatrix } from "@/server/deadlines/get-deadline-matrix";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { reopenDeadline } from "@/server/deadlines/reopen-deadline";
import { createTask } from "@/server/tasks/create-task";
import { updateTask } from "@/server/tasks/update-task";
import { waiveDeadline } from "@/server/deadlines/waive-deadline";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Write services return a Proposal for agent callers; these tests always run as a person.
function written<T>(p: Promise<T>): Promise<Exclude<T, { changes: unknown }>> {
  return p as Promise<Exclude<T, { changes: unknown }>>;
}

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
  ["companies", "READ"],
  ["services", "CREATE"],
  ["services", "READ"],
  ["deadlines", "CREATE"],
  ["deadlines", "READ"],
  ["deadlines", "UPDATE"],
  ["tasks", "CREATE"],
  ["tasks", "READ"],
  ["tasks", "UPDATE"],
];

// Creates a company with one annual service and its generated deadlines. Returns the first deadline.
async function fixture() {
  const ws = await makeWorkspace("dl");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const company = await createCompany(ctx, { uen: "202699002H", name: "Harbourline Logistics" });
  const catalog = await makeServiceCatalog(ws.id);
  const { service } = await written(assignServiceVariant(ctx, {
    companyId: company.id,
    serviceVariantId: catalog.variant.id,
    startDate: "2026-01-01",
    parameterValues: { ya: 2026 },
  }));
  await written(generateServiceCycles(ctx, { clientServiceId: service.id }));
  const deadline = await db.deadlineOccurrence.findFirstOrThrow({
    where: { workspaceId: ws.id, clientServiceId: service.id },
    orderBy: { operativeDueDate: "asc" },
  });
  return { ws, ctx, user, role, company, service, deadline };
}

describe("deadlines", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("round-trips the due date: the stored day shows the same day in Singapore", async () => {
    const { ctx, deadline } = await fixture();
    await db.deadlineOccurrence.update({ where: { id: deadline.id }, data: { operativeDueDate: new Date("2026-12-31T00:00:00.000Z") } });
    const row = await getDeadline(ctx, { deadlineId: deadline.id });
    expect(row.dueDay).toBe("2026-12-31");
    expect(formatDate(row.operativeDueDate)).toBe("31 Dec 2026");
  });

  it("closing needs proof, and a closed deadline cannot be closed again", async () => {
    const { ctx, deadline } = await fixture();
    await expect(closeDeadline(ctx, { deadlineId: deadline.id })).rejects.toBeInstanceOf(ValidationError);
    const closed = await written(closeDeadline(ctx, { deadlineId: deadline.id, proofNote: "BizFile receipt 123" }));
    expect(closed.status).toBe("COMPLETED");
    expect(closed.closedAt).not.toBeNull();
    expect(closed.closedProofNote).toBe("BizFile receipt 123");
    await expect(closeDeadline(ctx, { deadlineId: deadline.id, proofNote: "again" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("reopens a closed deadline and clears its proof", async () => {
    const { ctx, deadline } = await fixture();
    await written(closeDeadline(ctx, { deadlineId: deadline.id, proofNote: "receipt" }));
    const reopened = await written(reopenDeadline(ctx, { deadlineId: deadline.id }));
    expect(reopened.status).toBe("OPEN");
    expect(reopened.closedProofNote).toBeNull();
    expect(reopened.closedAt).toBeNull();
  });

  it("waives an open deadline with a reason", async () => {
    const { ctx, deadline } = await fixture();
    const waived = await written(waiveDeadline(ctx, { deadlineId: deadline.id, reason: "Client filed directly" }));
    expect(waived.status).toBe("WAIVED");
    expect(waived.waiverReason).toBe("Client filed directly");
  });

  it("counts overdue open deadlines and marks them OVERDUE", async () => {
    const { ctx, deadline } = await fixture();
    const before = await countOverdueDeadlines(ctx);
    await db.deadlineOccurrence.update({ where: { id: deadline.id }, data: { operativeDueDate: new Date("2020-01-01T00:00:00.000Z") } });
    expect(await countOverdueDeadlines(ctx)).toBe(before + 1);
    const table = await listDeadlines(ctx, { status: ["OPEN"], companyId: deadline.companyId });
    expect(table.rows.find((r) => r.id === deadline.id)?.timing).toBe("OVERDUE");
  });

  it("assigns an owner who is a workspace member, and refuses anyone else", async () => {
    const { ws, ctx, deadline, role } = await fixture();
    const colleague = await makeUser({ name: "Arjun Nair" });
    await makeMembership(colleague.id, ws.id, role.id);
    const outsider = await makeUser({ name: "Daniel Koh" });
    const assigned = await written(assignDeadlineOwner(ctx, { deadlineId: deadline.id, ownerUserId: colleague.id }));
    expect(assigned.monitoringOwnerId).toBe(colleague.id);
    await expect(assignDeadlineOwner(ctx, { deadlineId: deadline.id, ownerUserId: outsider.id })).rejects.toBeInstanceOf(ValidationError);
  });

  it("links a task to a deadline and shows the open task with its stage on the deadline row", async () => {
    const { ctx, deadline } = await fixture();
    const task = (await createTask(ctx, { title: "File the return", companyId: deadline.companyId, deadlineOccurrenceId: deadline.id })) as { id: string };
    const row = await getDeadline(ctx, { deadlineId: deadline.id });
    expect(row.linkedTask).toMatchObject({ id: task.id, title: "File the return", status: "NOT_STARTED" });
    const listed = await listDeadlines(ctx, { companyId: deadline.companyId });
    expect(listed.rows.find((r) => r.id === deadline.id)?.linkedTask?.id).toBe(task.id);
  });

  it("refuses a task link to a deadline of another company, or one that does not exist", async () => {
    const { ctx, deadline } = await fixture();
    const other = await createCompany(ctx, { uen: "202699003J", name: "Meranti Bio Labs" });
    await expect(createTask(ctx, { title: "Wrong company", companyId: other.id, deadlineOccurrenceId: deadline.id })).rejects.toBeInstanceOf(ValidationError);
    await expect(createTask(ctx, { title: "No such deadline", deadlineOccurrenceId: "missing-deadline" })).rejects.toThrow();
    const task = (await createTask(ctx, { title: "Plain task", companyId: other.id })) as { id: string };
    await expect(updateTask(ctx, { taskId: task.id, deadlineOccurrenceId: deadline.id })).rejects.toBeInstanceOf(ValidationError);
  });

  it("returns the matrix with the next open due date per client and filing type", async () => {
    const { ctx, deadline } = await fixture();
    const matrix = await getDeadlineMatrix(ctx, { from: "2026-01-01", to: "2026-12-31" });
    expect(matrix.companies.map((c) => c.name)).toContain("Harbourline Logistics");
    const cells = Object.values(matrix.cells[deadline.companyId] ?? {});
    expect(cells.length).toBeGreaterThan(0);
    expect(cells.some((cell) => cell.deadlineId === deadline.id && cell.dueDay === deadline.operativeDueDate.toISOString().slice(0, 10))).toBe(true);
    expect(matrix.columns.length).toBeGreaterThan(0);
  });
});
