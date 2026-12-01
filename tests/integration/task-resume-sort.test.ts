import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// A small cap so the cut can be tested without thousands of tasks.
vi.mock("@/server/tasks/task-sort-cap", () => ({ TASK_SORT_CAP: 3 }));
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { cancelTask } from "@/server/tasks/cancel-task";
import { createTask } from "@/server/tasks/create-task";
import { listTasks } from "@/server/tasks/list-tasks";
import { markTaskWaiting } from "@/server/tasks/mark-task-waiting";
import { pauseTask } from "@/server/tasks/pause-task";
import { resumeTask } from "@/server/tasks/resume-task";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [["tasks", "READ"], ["tasks", "CREATE"], ["tasks", "UPDATE"], ["companies", "READ"]];

let workspaceId: string;
let person: Ctx;
let companyId: string;

async function newTask(title: string, extra: { ownerId?: string; dueDate?: string } = {}): Promise<string> {
  await createTask(person, { title, companyId, ...extra });
  return (await db.task.findFirstOrThrow({ where: { workspaceId, title } })).id;
}

const status = async (id: string) => (await db.task.findUniqueOrThrow({ where: { id } })).status;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  const ws = await makeWorkspace("task-resume-sort");
  workspaceId = ws.id;
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  person = personCtx(user.id, ws.id, role.id);
  companyId = (await db.company.create({ data: { workspaceId, uen: "201812346K", name: "Kopi Lane Holdings Pte. Ltd." } })).id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("resume returns to the previous state", () => {
  it("restores In progress after Pause and after Mark waiting, and Not started likewise", async () => {
    const started = await newTask("Resume started");
    await db.task.update({ where: { id: started }, data: { status: "IN_PROGRESS" } });
    await pauseTask(person, { taskId: started });
    expect(await status(started)).toBe("PAUSED");
    await resumeTask(person, { taskId: started });
    expect(await status(started)).toBe("IN_PROGRESS");
    await markTaskWaiting(person, { taskId: started });
    await resumeTask(person, { taskId: started });
    expect(await status(started)).toBe("IN_PROGRESS");

    const fresh = await newTask("Resume fresh");
    await pauseTask(person, { taskId: fresh });
    await resumeTask(person, { taskId: fresh });
    expect(await status(fresh)).toBe("NOT_STARTED");
  });

  it("uses only the newest history entry, so an older Paused entry is not reused", async () => {
    const id = await newTask("Resume newest only");
    await db.task.update({ where: { id }, data: { status: "IN_PROGRESS" } });
    await pauseTask(person, { taskId: id });
    await resumeTask(person, { taskId: id });
    // Status changed outside the actions, so the newest entry no longer ends in the current status; the stages decide.
    await db.task.update({ where: { id }, data: { status: "PAUSED" } });
    await resumeTask(person, { taskId: id });
    expect(await status(id)).toBe("NOT_STARTED");
  });
});

describe("task list filters and sort", () => {
  it("sorts by company across two companies and by status words, and caps in-memory sorts", async () => {
    const other = await db.company.create({ data: { workspaceId, uen: "201812347K", name: "Atlas Trading Pte. Ltd." } });
    const mk = async (title: string, company: string, st?: "PAUSED" | "IN_PROGRESS") => {
      await createTask(person, { title, companyId: company });
      const id = (await db.task.findFirstOrThrow({ where: { workspaceId, title } })).id;
      if (st) await db.task.update({ where: { id }, data: { status: st } });
      return id;
    };
    await mk("Capsort a", companyId, "PAUSED");
    await mk("Capsort b", other.id, "IN_PROGRESS");
    const byCompany = await listTasks(person, { search: "Capsort", sort: { key: "companyName", dir: "asc" } });
    expect(byCompany.rows.map((r) => r.title)).toEqual(["Capsort b", "Capsort a"]);
    const byStatus = await listTasks(person, { search: "Capsort", sort: { key: "statusLabel", dir: "asc" } });
    expect(byStatus.rows.map((r) => r.title)).toEqual(["Capsort b", "Capsort a"]);
    expect(byStatus.capped).toBe(false);
    await mk("Capsort c", other.id);
    await mk("Capsort d", other.id);
    const capped = await listTasks(person, { search: "Capsort", sort: { key: "statusLabel", dir: "asc" }, limit: 2, page: 2 });
    expect(capped.capped).toBe(true);
    expect(capped.total).toBe(3);
    expect(capped.rows).toHaveLength(1);
    const dbSorted = await listTasks(person, { search: "Capsort", sort: { key: "title", dir: "asc" } });
    expect(dbSorted.capped).toBe(false);
    expect(dbSorted.total).toBe(4);
  });

  it("leaves cancelled tasks out when hideCancelled is set, and still finds them by status", async () => {
    const gone = await newTask("Hide me cancelled");
    await cancelTask(person, { taskId: gone, reason: "Client moved to another firm" });
    const all = await listTasks(person, { search: "Hide me cancelled", hideCancelled: true });
    expect(all.rows).toHaveLength(0);
    expect(all.total).toBe(0);
    expect((await listTasks(person, { search: "Hide me cancelled" })).rows).toHaveLength(1);
    const asked = await listTasks(person, { search: "Hide me cancelled", status: "CANCELLED", hideCancelled: true });
    expect(asked.rows.map((row) => row.id)).toEqual([gone]);
  });

  it("keeps a completed task out of Due this week", async () => {
    // Today in Singapore, which is always inside "today through Sunday".
    const today = new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
    const open = await newTask("Due soon open", { dueDate: today });
    const done = await newTask("Due soon done", { dueDate: today });
    await db.task.update({ where: { id: done }, data: { status: "COMPLETED" } });
    const found = await listTasks(person, { search: "Due soon", quick: "dueThisWeek" });
    const ids = found.rows.map((row) => row.id);
    expect(ids).not.toContain(done);
    expect(ids).toContain(open);
  });

  it("sorts by title in the database and by company or owner in memory, across pages", async () => {
    for (const title of ["Sortable bravo", "Sortable alpha", "Sortable charlie"]) await newTask(title);
    const byTitle = await listTasks(person, { search: "Sortable", sort: { key: "title", dir: "desc" }, limit: 2, page: 1 });
    expect(byTitle.rows.map((row) => row.title)).toEqual(["Sortable charlie", "Sortable bravo"]);
    expect(byTitle.total).toBe(3);
    const second = await listTasks(person, { search: "Sortable", sort: { key: "title", dir: "desc" }, limit: 2, page: 2 });
    expect(second.rows.map((row) => row.title)).toEqual(["Sortable alpha"]);
    const byCompany = await listTasks(person, { search: "Sortable", sort: { key: "companyName", dir: "asc" }, limit: 2, page: 2 });
    expect(byCompany.total).toBe(3);
    expect(byCompany.rows).toHaveLength(1);
    const byStatus = await listTasks(person, { search: "Sortable", sort: { key: "statusLabel", dir: "desc" } });
    expect(byStatus.rows).toHaveLength(3);
  });
});
