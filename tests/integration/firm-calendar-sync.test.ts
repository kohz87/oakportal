import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { db } from "@/lib/db/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { addStoredDays } from "@/lib/deadlines/add-stored-days";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { reconcileServiceDeadlines } from "@/server/client-services/reconcile-service-deadlines";
import { FIRM_CALENDAR_GRANTS, SOURCE_PROPERTY_ID } from "@/server/firm-calendar/calendar-constants";
import { syncFirmCalendar } from "@/server/firm-calendar/sync-firm-calendar";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { graphErrorReply } from "../helpers/fake-graph/graph-error-reply";
import { installFakeGraph } from "../helpers/fake-graph/install-fake-graph";
import { scriptFakeCalendar, type FakeCalendarState } from "../helpers/fake-graph/script-fake-calendar";
import { makeMembership } from "./helpers/make-membership";
import { makePeriodFixture } from "./helpers/make-period-fixture";
import { makeRole } from "./helpers/make-role";
import { makeStageWorkspace } from "./helpers/make-stage-workspace";
import { personCtx } from "./helpers/person-ctx";
import { startStageTask } from "./helpers/make-stage-task";

// The date engine is mocked: each occurrence is due on its period end.
vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    { key: "FILE", label: "File", dueDate: input.periodEnd, statutoryDueDate: input.periodEnd, milestones: [{ key: "FILE", label: "File", date: input.periodEnd }] },
  ]),
}));

const ONE_EVENT = "/users/:mb/calendars/:cal/events/:ev";
const SECRET = "client-secret-made-up-ABC123";
const TAG = SOURCE_PROPERTY_ID.toLowerCase();
const today = () => sgToday();
const dayAfter = (n: number) => addStoredDays(today(), n);

async function addConnector(workspaceId: string, extra: Record<string, unknown> = {}, isDefault = true) {
  const config = { tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: SECRET, mailbox: "office@firm.example", calendarEnabled: true, ...extra };
  return db.connector.create({
    data: { workspaceId, type: "SHAREPOINT", name: "Microsoft 365", provider: "microsoft-graph", isDefault, status: "ENABLED", configEncrypted: encryptText(JSON.stringify(config)) },
  });
}

// The mailbox keeps its calendars and events from one test to the next of a describe; each test gets a new fake Graph in front of it.
let state: FakeCalendarState = { calendars: [], events: [] };
let fake: ReturnType<typeof installFakeGraph>;
beforeEach(() => {
  vi.stubEnv("APP_URL", ""); // no host: the path alone
  clearTokenCache();
  fake = installFakeGraph();
  scriptFakeCalendar(fake, TAG, state);
});
afterEach(() => {
  vi.unstubAllEnvs();
  expectAllScripted();
});

describe("firm calendar sync: deadlines", () => {
  let ctx: ReturnType<typeof personCtx>;
  let workspaceId: string;
  let userId: string;
  let connectorId: string;
  let deadlineId: string;

  async function setDeadline(data: { operativeDueDate?: Date; status?: "OPEN" | "COMPLETED" | "WAIVED" | "CANCELLED" }) {
    await db.deadlineOccurrence.update({ where: { id: deadlineId }, data });
  }
  const writesOf = () => fake.requests.filter((r) => r.kind === "graph" && r.method !== "GET");

  beforeAll(async () => {
    state = { calendars: [], events: [] };
    const f = await makePeriodFixture("firm-cal-d", { uen: "202699999Z", incorporationDate: "2025-10-15", financialYearEndDay: 31, financialYearEndMonth: 12 }, "2025-10-15");
    await reconcileServiceDeadlines(f.ctx, { clientServiceId: f.service.id });
    workspaceId = f.ws.id;
    userId = f.user.id;
    await db.company.update({ where: { id: f.company.id }, data: { name: "ZZ Test Pte. Ltd." } });
    const all = await db.deadlineOccurrence.findMany({ where: { workspaceId }, orderBy: { id: "asc" } });
    expect(all.length).toBeGreaterThan(0);
    deadlineId = all[0]!.id;
    // Every other deadline of the fixture is out of the way.
    await db.deadlineOccurrence.updateMany({ where: { workspaceId, id: { not: deadlineId } }, data: { status: "CANCELLED" } });
    await db.deadlineOccurrence.update({ where: { id: deadlineId }, data: { monitoringOwnerId: userId } });
    const role = await makeRole(workspaceId, [["connectors", "UPDATE"]]);
    const member = f.user;
    await makeMembership(member.id, workspaceId, role.id).catch(() => undefined);
    ctx = personCtx(userId, workspaceId, role.id);
    connectorId = (await addConnector(workspaceId)).id;
  });
  afterAll(async () => {
    await db.$disconnect();
  });

  it("makes the calendar, puts the open deadline on it with its person and path, and writes one audit entry", async () => {
    await setDeadline({ operativeDueDate: dayAfter(10), status: "OPEN" });
    const result = await syncFirmCalendar(ctx, { connectorId });
    expect(result).toMatchObject({ ran: true, created: 1, updated: 0, deleted: 0, failed: 0, calendarCreated: true });
    expect(state.calendars.map((c) => c.name)).toEqual(["Oakportal deadlines"]);
    const post = fake.calls("POST", "/users/:mb/calendars/:cal/events")[0]?.body as { subject: string; body: { content: string }; start: { dateTime: string; timeZone: string } };
    expect(post.subject).toMatch(/ · ZZ Test Pte\. Ltd\.$/);
    expect(post.body.content).toMatch(/^Responsible: .+\nStatus: Open\nOpen in Oakportal: \/deadlines\?deadline=/);
    expect(post.start).toEqual({ dateTime: storedDayKey(dayAfter(10)) + "T00:00:00", timeZone: "Asia/Singapore" });
    expect(await db.calendarEventLink.count({ where: { workspaceId, connectorId } })).toBe(1);
    expect(await db.firmCalendar.count({ where: { workspaceId, connectorId } })).toBe(1);
    const audit = await db.auditLog.findMany({ where: { workspaceId, action: "FIRM_CALENDAR_SYNCED" } });
    expect(audit).toHaveLength(1);
    expect(JSON.stringify(audit)).not.toContain("ZZ Test");
    expect(JSON.stringify(audit)).not.toContain(SECRET);
  });

  it("a second run makes no request beyond the reads and writes no audit entry", async () => {
    const result = await syncFirmCalendar(ctx, { connectorId });
    expect(result).toMatchObject({ created: 0, updated: 0, deleted: 0, calendarCreated: false, message: "The firm calendar is up to date." });
    expect(fake.requests.filter((r) => r.kind === "graph").map((r) => r.method)).toEqual(["GET", "GET"]);
    expect(writesOf()).toEqual([]);
    expect(await db.auditLog.count({ where: { workspaceId, action: "FIRM_CALENDAR_SYNCED" } })).toBe(1);
  });

  it("keeps a deadline due today and 180 days ahead, and drops 181 days ahead, yesterday, and any closed status", async () => {
    const cases: { due: number; status: "OPEN" | "COMPLETED" | "WAIVED" | "CANCELLED"; on: boolean }[] = [
      { due: 0, status: "OPEN", on: true },
      { due: 180, status: "OPEN", on: true },
      { due: 181, status: "OPEN", on: false },
      { due: -1, status: "OPEN", on: false },
      { due: 10, status: "COMPLETED", on: false },
      { due: 10, status: "WAIVED", on: false },
      { due: 10, status: "CANCELLED", on: false },
    ];
    for (const c of cases) {
      await setDeadline({ operativeDueDate: dayAfter(c.due), status: c.status });
      await syncFirmCalendar(ctx, { connectorId });
      const tagged = state.events.filter((e) => e.tag === workspaceId + ":DEADLINE:" + deadlineId);
      expect(tagged, "due in " + c.due + " days, " + c.status).toHaveLength(c.on ? 1 : 0);
      expect(await db.calendarEventLink.count({ where: { workspaceId, connectorId } })).toBe(c.on ? 1 : 0);
    }
  });

  it("moves the event when the due date changes", async () => {
    await setDeadline({ operativeDueDate: dayAfter(20), status: "OPEN" });
    await syncFirmCalendar(ctx, { connectorId });
    await setDeadline({ operativeDueDate: dayAfter(21) });
    fake.requests.length = 0;
    expect(await syncFirmCalendar(ctx, { connectorId })).toMatchObject({ updated: 1, created: 0 });
    expect(writesOf().map((r) => r.method)).toEqual(["PATCH"]);
  });

  it("takes its events over again when a restore emptied the link and calendar tables (no copies)", async () => {
    const eventsBefore = state.events.length;
    await db.calendarEventLink.deleteMany({ where: { workspaceId } });
    await db.firmCalendar.deleteMany({ where: { workspaceId } });
    fake.requests.length = 0;
    const result = await syncFirmCalendar(ctx, { connectorId });
    expect(result).toMatchObject({ created: 0, updated: 1, calendarCreated: false });
    expect(state.events).toHaveLength(eventsBefore);
    expect(state.calendars).toHaveLength(1);
    expect(fake.calls("POST", "/users/:mb/calendars")).toHaveLength(0);
    expect(await db.calendarEventLink.count({ where: { workspaceId } })).toBe(1);
    expect(await db.firmCalendar.count({ where: { workspaceId } })).toBe(1);
  });

  it("fills a new calendar when the old one was deleted in Outlook or the calendar name was changed", async () => {
    await setDeadline({ operativeDueDate: dayAfter(30), status: "OPEN" });
    await syncFirmCalendar(ctx, { connectorId });
    // Deleted in Outlook: the calendar and its events are gone, the link rows are still here.
    state.calendars.length = 0;
    state.events.length = 0;
    expect(await syncFirmCalendar(ctx, { connectorId })).toMatchObject({ created: 1, calendarCreated: true });
    const links = await db.calendarEventLink.findMany({ where: { workspaceId, connectorId } });
    expect(links.map((l) => l.eventId)).toEqual(state.events.map((e) => e.id));
    // Renamed in the settings: a calendar of the new name is made and filled, and our events are taken out of the old one.
    const saved = await db.connector.findUniqueOrThrow({ where: { id: connectorId } });
    const { decryptText } = await import("@/lib/crypto/decrypt-text");
    const config = JSON.parse(decryptText(saved.configEncrypted)) as Record<string, unknown>;
    await db.connector.update({ where: { id: connectorId }, data: { configEncrypted: encryptText(JSON.stringify({ ...config, calendarName: "Firm deadlines" })) } });
    state.events.push({ id: "staff-own", tag: null, calendarId: state.calendars[0]?.id });
    const audits = await db.auditLog.count({ where: { workspaceId, action: "FIRM_CALENDAR_SYNCED" } });
    expect(await syncFirmCalendar(ctx, { connectorId })).toMatchObject({ created: 1, deleted: 1, calendarCreated: true });
    expect(state.calendars.map((c) => c.name)).toEqual(["Oakportal deadlines", "Firm deadlines"]);
    expect(state.events.map((e) => e.calendarId === state.calendars[0]?.id)).toEqual([true, false]); // only the staff's own event is left in the old calendar
    expect(state.events[0]?.id).toBe("staff-own");
    expect(await db.auditLog.count({ where: { workspaceId, action: "FIRM_CALENDAR_SYNCED" } })).toBe(audits + 1);
    const after = await db.calendarEventLink.findMany({ where: { workspaceId, connectorId } });
    expect(after).toHaveLength(1);
    expect(after[0]?.eventId).toBe(state.events.at(-1)?.id);
    await db.connector.update({ where: { id: connectorId }, data: { configEncrypted: encryptText(JSON.stringify(config)) } });
  });

  it("keeps the old calendar's id and fills nothing new when clearing the old calendar partly fails, and finishes on the next run", async () => {
    // After the rename test the settings name the old calendar again; the one we remember is "Firm deadlines" with our event in it.
    const remembered = (await db.firmCalendar.findFirstOrThrow({ where: { workspaceId, connectorId } })).calendarId;
    const stuck = state.events.find((e) => e.tag !== null && e.calendarId === remembered);
    expect(stuck).toBeDefined();
    let failing = true;
    fake.on("DELETE", ONE_EVENT, (request) => {
      if (failing) return graphErrorReply(500, "ErrorInternalServerError");
      const i = state.events.findIndex((e) => request.path.endsWith("/" + e.id));
      if (i >= 0) state.events.splice(i, 1);
      return { status: 204 };
    });
    const first = await syncFirmCalendar(ctx, { connectorId });
    expect(first).toMatchObject({ created: 0, deleted: 0, failed: 1 });
    expect(first.message).toContain("new one is not filled");
    expect(first.message).not.toContain("up to date");
    expect((await syncFirmCalendar(ctx, { connectorId })).message).toContain("new one is not filled"); // still held back on the next run
    expect((await db.firmCalendar.findFirstOrThrow({ where: { workspaceId, connectorId } })).calendarId).toBe(remembered);
    expect(await db.calendarEventLink.count({ where: { workspaceId, connectorId, eventId: stuck!.id } })).toBe(1);
    expect(fake.calls("POST", "/users/:mb/calendars/:cal/events")).toHaveLength(0);
    failing = false;
    expect(await syncFirmCalendar(ctx, { connectorId })).toMatchObject({ created: 1, deleted: 1, failed: 0 });
    expect(state.events.filter((e) => e.tag !== null && e.calendarId === remembered)).toEqual([]);
    expect(state.events.filter((e) => e.tag !== null)).toHaveLength(1);
  });

  it("does nothing, and sends nothing, while another sync of the workspace holds the lock", async () => {
    const { withAdvisoryLock } = await import("@/lib/jobs/with-advisory-lock");
    const held = await withAdvisoryLock("firm-calendar:" + workspaceId, () => syncFirmCalendar(ctx, { connectorId }));
    expect(held).toMatchObject({ ran: true, value: { ran: false, message: "A calendar sync is already running." } });
    expect(fake.requests).toEqual([]);
  });

  it("leaves the events of other people alone", async () => {
    state.events.length = 0; // the orphan left in the old calendar by the rename test is not part of this one
    state.events.push({ id: "someone-else", subject: "Staff lunch", tag: null });
    await syncFirmCalendar(ctx, { connectorId }); // our own event comes back first, next to theirs
    expect(state.events.map((e) => e.id)).toContain("someone-else");
    await db.calendarEventLink.deleteMany({ where: { workspaceId } });
    await setDeadline({ status: "COMPLETED" });
    await syncFirmCalendar(ctx, { connectorId });
    expect(state.events.map((e) => e.id)).toEqual(["someone-else"]);
  });

  it("refuses a person without the permission, an agent, and a connector that is not ready; the job's system ctx works", async () => {
    const weak = personCtx(userId, workspaceId, (await makeRole(workspaceId, [["connectors", "READ"]])).id);
    await expect(syncFirmCalendar(weak, { connectorId })).rejects.toThrow(/permission/);
    await expect(syncFirmCalendar({ ...ctx, actor: "agent" }, { connectorId })).rejects.toThrow(/Agents cannot/);
    const off = await addConnector(workspaceId, { calendarEnabled: false }, false);
    await expect(syncFirmCalendar(ctx, { connectorId: off.id })).rejects.toThrow(/Switch the connector on/);
    await db.connector.delete({ where: { id: off.id } });
    expect(await syncFirmCalendar(makeSystemCtx(workspaceId, "Firm calendar sync", FIRM_CALENDAR_GRANTS))).toMatchObject({ ran: true });
    expect(fake.requests.some((r) => r.kind === "graph" && r.method === "GET")).toBe(true);
  });

  it("tells a non-default connector with the calendar on to become the default when the default keeps no calendar", async () => {
    await db.connector.update({ where: { id: connectorId }, data: { isDefault: false } });
    const plain = await addConnector(workspaceId, { calendarEnabled: false }, true);
    try {
      await expect(syncFirmCalendar(ctx, { connectorId })).rejects.toThrow("Make this connector the default to keep the calendar from it.");
    } finally {
      await db.connector.delete({ where: { id: plain.id } });
      await db.connector.update({ where: { id: connectorId }, data: { isDefault: true } });
    }
  });

  it("does nothing, quietly, for a workspace with no calendar set up", async () => {
    const other = await makeStageWorkspace("firm-cal-none");
    const fresh = fake.requests.length;
    const result = await syncFirmCalendar(makeSystemCtx(other.ws.id, "Firm calendar sync", FIRM_CALENDAR_GRANTS));
    expect(result).toMatchObject({ ran: false, message: "No Microsoft 365 calendar is set up." });
    expect(fake.requests.length).toBe(fresh);
  });
});

describe("firm calendar job", () => {
  it("is registered with the core jobs, every 30 minutes, and has a plain name", async () => {
    const { registerCoreJobs } = await import("@/lib/jobs/register-core-jobs");
    const { getJob } = await import("@/lib/jobs/registry");
    const { jobLabel } = await import("@/lib/jobs/job-label");
    registerCoreJobs();
    expect(getJob("firm-calendar-sync")?.cronExpr).toBe("*/30 * * * *");
    expect(jobLabel("firm-calendar-sync")).toBe("Firm calendar updates");
  });
});

describe("firm calendar sync: tasks", () => {
  it("puts an open task with a due date on the calendar under its title and company, and leaves out done, undated and far tasks", async () => {
    state.calendars.length = 0;
    state.events.length = 0;
    const env = await makeStageWorkspace("firm-cal-t");
    await db.company.update({ where: { id: env.company.id }, data: { name: "ZZ Test Pte. Ltd." } });
    const role = await makeRole(env.ws.id, [["connectors", "UPDATE"]]);
    const ctx = personCtx(env.user.id, env.ws.id, role.id);
    const connector = await addConnector(env.ws.id);
    const dated = await startStageTask(env, { name: "Prepare accounts", actionType: "MANUAL" }, { dueDate: storedDayKey(dayAfter(5)) });
    await startStageTask(env, { name: "Far", actionType: "MANUAL" }, { dueDate: storedDayKey(dayAfter(300)) });
    const done = await startStageTask(env, { name: "Done", actionType: "MANUAL" }, { dueDate: storedDayKey(dayAfter(6)) });
    await startStageTask(env, { name: "Undated", actionType: "MANUAL" });
    const internal = await startStageTask(env, { name: "Internal", actionType: "MANUAL" }, { companyId: null, dueDate: storedDayKey(dayAfter(7)) });
    await db.task.update({ where: { id: done.taskId }, data: { status: "COMPLETED" } });
    await db.task.update({ where: { id: dated.taskId }, data: { ownerId: env.user.id } });
    await syncFirmCalendar(ctx, { connectorId: connector.id });
    const posts = fake.calls("POST", "/users/:mb/calendars/:cal/events").map((r) => r.body as { subject: string; body: { content: string } });
    expect(posts.map((p) => p.subject).sort()).toEqual(["Internal for Kopi Lane", "Prepare accounts for Kopi Lane · ZZ Test Pte. Ltd."]);
    expect(posts.find((p) => p.subject.includes("Prepare"))?.body.content).toBe("Responsible: Mei Ling Tan\nStatus: Not started\nOpen in Oakportal: /tasks/" + dated.taskId);
    expect(posts.find((p) => p.subject.startsWith("Internal"))?.body.content).toContain("Responsible: Unassigned");
    expect(state.events.map((e) => e.tag).sort()).toEqual([env.ws.id + ":TASK:" + dated.taskId, env.ws.id + ":TASK:" + internal.taskId].sort());
  });
});

describe("firm calendar sync: two workspaces, one mailbox", () => {
  async function setUp(prefix: string) {
    const env = await makeStageWorkspace(prefix);
    const role = await makeRole(env.ws.id, [["connectors", "UPDATE"]]);
    const ctx = personCtx(env.user.id, env.ws.id, role.id);
    const connector = await addConnector(env.ws.id);
    const task = await startStageTask(env, { name: "Prepare accounts", actionType: "MANUAL" }, { dueDate: storedDayKey(dayAfter(5)) });
    return { env, ctx, connector, task };
  }

  it("keeps each workspace's events apart on a shared calendar, and the button takes only the connector the job uses", async () => {
    state.calendars.length = 0;
    state.events.length = 0;
    const a = await setUp("firm-cal-a");
    const b = await setUp("firm-cal-b");
    await syncFirmCalendar(a.ctx, { connectorId: a.connector.id });
    await syncFirmCalendar(b.ctx, { connectorId: b.connector.id });
    expect(state.calendars).toHaveLength(1);
    const tagA = a.env.ws.id + ":TASK:" + a.task.taskId;
    const tagB = b.env.ws.id + ":TASK:" + b.task.taskId;
    expect(state.events.map((e) => e.tag).sort()).toEqual([tagA, tagB].sort());
    // Neither run undoes the other.
    expect(await syncFirmCalendar(a.ctx, { connectorId: a.connector.id })).toMatchObject({ created: 0, updated: 0, deleted: 0 });
    expect(await syncFirmCalendar(b.ctx, { connectorId: b.connector.id })).toMatchObject({ created: 0, updated: 0, deleted: 0 });
    // A's task is done: only A's event goes.
    await db.task.update({ where: { id: a.task.taskId }, data: { status: "COMPLETED" } });
    expect(await syncFirmCalendar(a.ctx, { connectorId: a.connector.id })).toMatchObject({ deleted: 1, created: 0 });
    expect(state.events.map((e) => e.tag)).toEqual([tagB]);
    // A second connector of the same workspace is refused by the button; the one the job uses is accepted.
    const second = await addConnector(b.env.ws.id, {}, false);
    await expect(syncFirmCalendar(b.ctx, { connectorId: second.id })).rejects.toThrow(/another Microsoft 365 connector/);
    expect(await syncFirmCalendar(b.ctx, { connectorId: b.connector.id })).toMatchObject({ ran: true });
  });

  it("writes the audit entry with the counts so far when the run is stopped half-way", async () => {
    state.calendars.length = 0;
    state.events.length = 0;
    const a = await setUp("firm-cal-stop");
    await startStageTask(a.env, { name: "Second", actionType: "MANUAL" }, { dueDate: storedDayKey(dayAfter(6)) });
    fake.on("POST", "/users/:mb/calendars/:cal/events", [{ status: 201, json: { id: "made-1" } }, graphErrorReply(403, "ErrorAccessDenied")]);
    await expect(syncFirmCalendar(a.ctx, { connectorId: a.connector.id })).rejects.toThrow(/no access/);
    const audit = await db.auditLog.findMany({ where: { workspaceId: a.env.ws.id, action: "FIRM_CALENDAR_SYNCED" } });
    expect(audit).toHaveLength(1);
    expect(audit[0]?.summary).toContain("1 added");
  });
});
