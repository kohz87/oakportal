import "./load-test-env";
import { describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { SG_PUBLIC_HOLIDAYS } from "@/lib/deadlines/sg-public-holidays";
import { addHoliday } from "@/server/calendar/add-holiday";
import { createCalendar } from "@/server/calendar/create-calendar";
import { getCalendar } from "@/server/calendar/get-calendar";
import { importPublicHolidays } from "@/server/calendar/import-public-holidays";
import { listCalendars } from "@/server/calendar/list-calendars";
import { removeHoliday } from "@/server/calendar/remove-holiday";
import { updateCalendar } from "@/server/calendar/update-calendar";
import type { CalendarDto } from "@/server/calendar/to-calendar-dto";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

type ImportTally = { added: number; updated: number; unchanged: number; kept: number };

const CALENDAR_GRANTS: [string, PermissionAction][] = [
  ["calendar", "READ"],
  ["calendar", "CREATE"],
  ["calendar", "UPDATE"],
  ["calendar", "DELETE"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = CALENDAR_GRANTS) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

describe("business calendars", () => {
  it("creates a calendar with Saturday and Sunday as weekend days, and lists it", async () => {
    const { ctx } = await tenant("cal-create");
    const created = (await createCalendar(ctx, { name: "Kopi Lane Business Calendar" })) as CalendarDto;
    expect(created.weekendDays).toEqual([0, 6]);
    expect(created.revision).toBe(1);
    const listed = await listCalendars(ctx, {});
    expect(listed.calendars.map((c) => c.name)).toEqual(["Kopi Lane Business Calendar"]);
  });

  it("stores a holiday as a Singapore day and returns the same day", async () => {
    const { ws, ctx } = await tenant("cal-holiday");
    const cal = (await createCalendar(ctx, { name: "Harbourline Calendar" })) as CalendarDto;
    const after = (await addHoliday(ctx, { calendarId: cal.id, date: "2026-06-01", name: "Vesak Day (in lieu)" })) as CalendarDto;
    expect(after.holidays.map((h) => h.date)).toEqual(["2026-06-01"]);
    expect(after.revision).toBe(2);
    const raw = await db.businessHoliday.findFirst({ where: { workspaceId: ws.id, calendarId: cal.id } });
    expect(raw?.date.toISOString()).toBe("2026-06-01T00:00:00.000Z");
  });

  it("rejects a date that is not a real calendar day", async () => {
    const { ctx } = await tenant("cal-bad-date");
    const cal = (await createCalendar(ctx, { name: "Bad Date Calendar" })) as CalendarDto;
    await expect(addHoliday(ctx, { calendarId: cal.id, date: "2026-02-30", name: "Nope" })).rejects.toBeInstanceOf(ValidationError);
  });

  it("can add back a holiday that was removed on the same day", async () => {
    const { ctx } = await tenant("cal-revive");
    const cal = (await createCalendar(ctx, { name: "Revive Calendar" })) as CalendarDto;
    await addHoliday(ctx, { calendarId: cal.id, date: "2026-06-01", name: "Closure" });
    await removeHoliday(ctx, { calendarId: cal.id, date: "2026-06-01" });
    const again = (await addHoliday(ctx, { calendarId: cal.id, date: "2026-06-01", name: "Closure again" })) as CalendarDto;
    expect(again.holidays).toHaveLength(1);
    expect(again.holidays[0].name).toBe("Closure again");
    await expect(addHoliday(ctx, { calendarId: cal.id, date: "2026-06-01", name: "Twice" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("bumps the revision only when weekend days change", async () => {
    const { ctx } = await tenant("cal-revision");
    const cal = (await createCalendar(ctx, { name: "Revision Calendar" })) as CalendarDto;
    const weekend = (await updateCalendar(ctx, { calendarId: cal.id, weekendDays: [5, 6] })) as CalendarDto;
    expect(weekend.revision).toBe(2);
    const renamed = (await updateCalendar(ctx, { calendarId: cal.id, name: "Renamed Calendar" })) as CalendarDto;
    expect(renamed.revision).toBe(2);
    expect(renamed.name).toBe("Renamed Calendar");
  });

  it("imports the MOM list once and never overwrites a manual holiday", async () => {
    const { ctx } = await tenant("cal-import");
    const cal = (await createCalendar(ctx, { name: "Import Calendar" })) as CalendarDto;
    await addHoliday(ctx, { calendarId: cal.id, date: "2026-06-01", name: "Office closure" });
    const first = (await importPublicHolidays(ctx, { calendarId: cal.id })) as ImportTally;
    expect(first.added).toBe(SG_PUBLIC_HOLIDAYS.length - 1);
    expect(first.kept).toBe(1);
    const second = (await importPublicHolidays(ctx, { calendarId: cal.id })) as ImportTally;
    expect(second.added).toBe(0);
    expect(second.unchanged).toBe(SG_PUBLIC_HOLIDAYS.length - 1);
    const reloaded = await getCalendar(ctx, { calendarId: cal.id });
    const manual = reloaded.holidays.find((h) => h.date === "2026-06-01");
    expect(manual).toMatchObject({ name: "Office closure", sourceType: "MANUAL" });
    expect(reloaded.holidays).toHaveLength(SG_PUBLIC_HOLIDAYS.length);
  });

  it("refuses a person without calendar create permission", async () => {
    const { ctx } = await tenant("cal-noperm", []);
    await expect(createCalendar(ctx, { name: "Nope" })).rejects.toBeInstanceOf(PermissionError);
  });

  it("gives an agent a proposal and writes no calendar", async () => {
    const { ws, ctx } = await tenant("cal-agent");
    const agent = { ...ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Score" };
    const proposal = await createCalendar(agent, { name: "Agent Calendar" });
    expect(proposal).toMatchObject({ kind: "proposed", proposalId: expect.any(String) });
    expect(await db.proposal.findFirst({ where: { workspaceId: ws.id, resource: "calendar", status: "PENDING" } })).not.toBeNull();
    expect(await db.businessCalendar.count({ where: { workspaceId: ws.id } })).toBe(0);
  });
});