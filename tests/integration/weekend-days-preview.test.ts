import "./load-test-env";
import { describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { createCalendar } from "@/server/calendar/create-calendar";
import { previewWeekendDays } from "@/server/calendar/preview-weekend-days";
import { updateCalendar } from "@/server/calendar/update-calendar";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { planServiceDeadlines } from "@/server/client-services/plan-service-deadlines";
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

// The date engine is mocked: each occurrence is due on its period end, one day earlier when Friday is a weekend day.
vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date; weekendDays?: readonly number[] }) => {
    const due = input.weekendDays?.includes(5) ? new Date(input.periodEnd.getTime() - 24 * 60 * 60 * 1000) : input.periodEnd;
    return [
      {
        key: "FILE",
        label: "File",
        dueDate: due,
        statutoryDueDate: due,
        milestones: [{ key: "FILE", label: "File", date: due }],
      },
    ];
  }),
}));

// The real planner, watched so a test can say it never ran.
vi.mock("@/server/client-services/plan-service-deadlines", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/client-services/plan-service-deadlines")>();
  return { planServiceDeadlines: vi.fn(real.planServiceDeadlines) };
});

const GRANTS: [string, PermissionAction][] = [
  ["companies", "CREATE"],
  ["services", "CREATE"],
  ["services", "READ"],
  ["deadlines", "CREATE"],
  ["deadlines", "READ"],
  ["deadlines", "UPDATE"],
  ["calendar", "READ"],
  ["calendar", "CREATE"],
  ["calendar", "UPDATE"],
];

// A workspace with one calendar (created before the service, so it drives the deadlines) and one annual service.
async function fixture(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const calendar = await written(createCalendar(ctx, { name: "Kopi Lane Calendar" }));
  const company = await createCompany(ctx, { uen: "202699102M", name: "Kopi Lane Holdings" });
  const catalog = await makeServiceCatalog(ws.id);
  const { service } = await written(
    assignServiceVariant(ctx, {
      companyId: company.id,
      serviceVariantId: catalog.variant.id,
      startDate: "2026-01-01",
      parameterValues: { ya: 2026 },
    }),
  );
  await reconcileServiceDeadlines(ctx, { clientServiceId: service.id });
  return { ws, ctx, service, calendarId: calendar.id };
}

async function operativeDates(clientServiceId: string) {
  const rows = await db.deadlineOccurrence.findMany({
    where: { clientServiceId },
    select: { id: true, status: true, operativeDueDate: true },
    orderBy: { id: "asc" },
  });
  return new Map(rows.map((r) => [r.id, { status: r.status, date: r.operativeDueDate.getTime() }]));
}

describe("previewWeekendDays", () => {
  it("counts the open deadlines that would move and writes nothing", async () => {
    const { ctx, service, calendarId } = await fixture("weekend-preview-count");
    const before = await operativeDates(service.id);
    const calendarBefore = await db.businessCalendar.findUniqueOrThrow({ where: { id: calendarId } });

    const { moving } = await previewWeekendDays(ctx, { calendarId, weekendDays: [0, 5, 6] });
    expect(moving).toBeGreaterThan(0);

    expect(await operativeDates(service.id)).toEqual(before);
    const calendarAfter = await db.businessCalendar.findUniqueOrThrow({ where: { id: calendarId } });
    expect(calendarAfter.weekendDays).toEqual(calendarBefore.weekendDays);
    expect(calendarAfter.revision).toBe(calendarBefore.revision);
  });

  it("leaves out an open deadline that was dated by hand", async () => {
    const { ctx, service, calendarId } = await fixture("weekend-preview-override");
    const full = (await previewWeekendDays(ctx, { calendarId, weekendDays: [0, 5, 6] })).moving;
    const open = await db.deadlineOccurrence.findFirstOrThrow({ where: { clientServiceId: service.id, status: "OPEN" } });
    await db.deadlineOccurrence.update({ where: { id: open.id }, data: { dateOverridden: true } });

    const { moving } = await previewWeekendDays(ctx, { calendarId, weekendDays: [0, 5, 6] });
    expect(moving).toBe(full - 1);
  });

  it("predicts exactly the dates that the real update then changes", async () => {
    const { ctx, service, calendarId } = await fixture("weekend-preview-match");
    const { moving } = await previewWeekendDays(ctx, { calendarId, weekendDays: [0, 5, 6] });
    const before = await operativeDates(service.id);

    await written(updateCalendar(ctx, { calendarId, weekendDays: [0, 5, 6] }));

    const after = await operativeDates(service.id);
    let changed = 0;
    for (const [id, row] of before) {
      if (row.status === "OPEN" && after.get(id)?.date !== row.date) changed += 1;
    }
    expect(changed).toBeGreaterThan(0);
    expect(changed).toBe(moving);
  });

  it("reports nothing to move when the days are the current ones", async () => {
    const { ctx, calendarId } = await fixture("weekend-preview-same");
    expect(await previewWeekendDays(ctx, { calendarId, weekendDays: [0, 6] })).toEqual({ moving: 0 });
  });

  it("reports nothing to move for a later-named calendar, which drives no deadlines", async () => {
    const { ctx } = await fixture("weekend-preview-zulu");
    const zulu = await written(createCalendar(ctx, { name: "Zulu Calendar" }));
    vi.mocked(planServiceDeadlines).mockClear();
    expect(await previewWeekendDays(ctx, { calendarId: zulu.id, weekendDays: [0, 5, 6] })).toEqual({ moving: 0 });
    expect(planServiceDeadlines).not.toHaveBeenCalled();
  });

  it("refuses a reader who cannot update calendars, and another workspace's calendar", async () => {
    const { ws, ctx } = await fixture("weekend-preview-denied");
    const readerRole = await makeRole(ws.id, [["calendar", "READ"]]);
    const reader = personCtx(ctx.userId ?? "", ws.id, readerRole.id);
    const calendarId = (await written(createCalendar(ctx, { name: "Zulu Annex" }))).id;
    await expect(previewWeekendDays(reader, { calendarId, weekendDays: [0, 5, 6] })).rejects.toBeInstanceOf(PermissionError);

    const other = await fixture("weekend-preview-other");
    await expect(previewWeekendDays(ctx, { calendarId: other.calendarId, weekendDays: [0, 5, 6] })).rejects.toBeInstanceOf(NotFoundError);
  });
});
