import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { formatDate } from "@/lib/time/format-date";
import { listTasks } from "@/server/tasks/list-tasks";
import { TasksTab } from "./TasksTab";

vi.mock("@/server/tasks/list-tasks", () => ({ listTasks: vi.fn() }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn() }));
vi.mock("./CompanyNewTask", () => ({ CompanyNewTask: (props: { secondary?: boolean }) => <button type="button" data-secondary={String(props.secondary === true)}>NEW TASK MARKER</button> }));
vi.mock("./TasksShowChips", () => ({ TasksShowChips: () => null }));
vi.mock("next/link", () => ({ default: (props: { href: string; children?: ReactNode }) => <a href={props.href}>{props.children}</a> }));

const ctx = { userId: "u1", roleId: "r1" } as unknown as Ctx;
const due = new Date("2027-01-03T00:00:00Z");

// A list row as the service returns it, with the parts toTaskView reads.
const TASK = {
  id: "t1",
  title: "ZZ UX TEST task",
  status: "IN_PROGRESS",
  dueDate: due,
  createdAt: new Date("2026-12-01T00:00:00Z"),
  updatedAt: new Date("2026-12-02T00:00:00Z"),
  failureReason: null,
  pipeline: { name: "ZZ Pipeline" },
  currentStage: { name: "Review", position: 2 },
  stageCount: 3,
  company: { name: "ZZ UX TEST Pte. Ltd." },
  owner: { name: "ZZ UX TEST Owner" },
};

// Renders the tab with the service answering with the given rows (one task by default), or refusing when denied.
async function render(show: "open" | "done" | "all", opts: { canCreate?: boolean; rows?: unknown[]; total?: number; denied?: boolean } = {}) {
  const rows = opts.rows ?? [TASK];
  vi.mocked(hasPermission).mockResolvedValue(opts.canCreate ?? true);
  if (opts.denied) vi.mocked(listTasks).mockRejectedValue(new PermissionError());
  else vi.mocked(listTasks).mockResolvedValue({ rows, total: opts.total ?? rows.length, capped: false, page: 1, limit: 50 } as never);
  return renderToStaticMarkup(await TasksTab({ companyId: "c1", companyName: "ZZ UX TEST Pte. Ltd.", ctx, show }));
}

beforeEach(() => {
  vi.mocked(listTasks).mockReset();
});

describe("TasksTab", () => {
  it("lists each task with its title, pipeline and stage, owner and due date, linked to the task", async () => {
    const html = await render("open");
    expect(html).toContain("ZZ UX TEST task");
    expect(html).toContain("ZZ Pipeline · Review");
    expect(html).toContain("ZZ UX TEST Owner");
    expect(html).toContain(formatDate(due));
    expect(html).toContain('href="/tasks/t1"');
  });

  it("says the person cannot see tasks, and lists none, without the right to read them", async () => {
    const html = await render("open", { denied: true });
    expect(html).toContain("You cannot see tasks. Ask an admin for access.");
    expect(html).not.toContain("ZZ UX TEST task");
  });

  it("offers New task only with the right to create tasks", async () => {
    expect(await render("open", { canCreate: true })).toContain("NEW TASK MARKER");
    expect(await render("open", { canCreate: false })).not.toContain("NEW TASK MARKER");
  });

  // The header's New task is the page's one primary button, so the one on the tab is secondary.
  it("makes the tab's New task a secondary button", async () => {
    expect(await render("open")).toContain('data-secondary="true"');
  });

  it("asks the service for open tasks in the open view", async () => {
    await render("open");
    expect(vi.mocked(listTasks).mock.calls[0]?.[1]).toMatchObject({ companyId: "c1", open: true });
  });

  it("asks for completed tasks in the done view", async () => {
    await render("done");
    expect(vi.mocked(listTasks).mock.calls[0]?.[1]).toMatchObject({ companyId: "c1", status: "COMPLETED" });
  });

  it("asks for open tasks first in the all view", async () => {
    await render("all");
    expect(vi.mocked(listTasks).mock.calls[0]?.[1]).toMatchObject({ companyId: "c1", open: true });
  });

  it("pages a long list: the total, the range and a link to the next page that keeps the filter", async () => {
    const rows = Array.from({ length: 50 }, (_, index) => ({ ...TASK, id: "t" + index }));
    const html = await render("done", { rows, total: 120 });
    expect(html).toContain("1-50 of 120 tasks");
    expect(html).toContain('href="/companies/c1?tab=tasks&amp;show=done&amp;page=2"');
  });
});
