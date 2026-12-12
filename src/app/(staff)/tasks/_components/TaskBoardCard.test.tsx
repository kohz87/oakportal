import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { TaskRowView } from "../_lib/to-task-view";
import { TaskBoardCard } from "./TaskBoardCard";

describe("TaskBoardCard", () => {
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

  const renderCard = (row: TaskRowView): string => renderToStaticMarkup(<TaskBoardCard task={row} href="/tasks?task=t1" />);

  it("is headed by the company", () => {
    expect(renderCard(makeRow())).toContain('<b class="board-co">Kopi Lane Holdings</b>');
  });

  it("shows the card title with the latest note", () => {
    expect(renderCard(makeRow({ cardTitle: "Annual return, FY 2026" }))).toContain("Annual return, FY 2026 · Working on Director review");
  });

  it("does not repeat the pipeline and company name as the title", () => {
    const html = renderCard(makeRow({ title: "Client Onboarding", cardTitle: null }));
    expect(html).not.toContain("Client Onboarding");
    expect(html).toContain("Working on Director review");
    expect(html).not.toContain(" · Working");
  });

  it("marks late work with a red Overdue pill", () => {
    const html = renderCard(makeRow({ overdue: true }));
    expect(html).toContain(">Overdue<");
    expect(html).toContain("</span></span><span>31 Oct 2026</span>");
  });

  it("does not mark work that is not late", () => {
    expect(renderCard(makeRow({ overdue: false }))).not.toContain("Overdue");
  });
});
