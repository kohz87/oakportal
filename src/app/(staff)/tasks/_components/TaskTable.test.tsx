import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { TaskRowView } from "../_lib/to-task-view";
import { TaskTable } from "./TaskTable";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/tasks",
  useSearchParams: () => new URLSearchParams(),
}));

describe("TaskTable", () => {
  const makeRow = (overrides: Partial<TaskRowView> = {}): TaskRowView => ({
    id: "t1",
    title: "Annual return, FY 2026",
    companyName: "Kopi Lane Holdings",
    pipelineName: "Annual compliance",
    status: "IN_PROGRESS",
    statusLabel: "In progress",
    statusTone: "blue",
    stageName: "Director review",
    stagePosition: 2,
    stageLabel: "Director review",
    stageCount: 3,
    ownerName: "Mei Ling Tan",
    dueDate: new Date("2026-10-31T00:00:00Z"),
    dueLabel: "31 Oct 2026",
    overdue: true,
    cardTitle: "Annual return, FY 2026",
    latest: "Working on Director review",
    ...overrides,
  });

  const renderTable = (row: TaskRowView): string =>
    renderToStaticMarkup(
      <TaskTable rows={[row]} hrefBase="/tasks" search={null} filters={null} searchText="" filterLabels={[]} clearHref="/tasks" />,
    );

  it("shows a late task's due date as a red Overdue pill", () => {
    const html = renderTable(makeRow({ overdue: true }));
    expect(html).toContain(">Overdue<");
    expect(html).toContain("</span></span><span>31 Oct 2026</span>");
    expect(html).toContain("t-red");
  });

  it("shows a task that is not late as its plain due date", () => {
    const html = renderTable(makeRow({ overdue: false }));
    expect(html).toContain("31 Oct 2026");
    expect(html).not.toContain("Overdue");
  });

  it("passes the stage total through to the stage bar", () => {
    expect(renderTable(makeRow())).toContain('aria-label="Stage 2 of 3"');
  });

  it("gives the Stage column 24 of the 75 width units", () => {
    expect(renderTable(makeRow())).toContain("--col-w:32.000%");
  });
});
