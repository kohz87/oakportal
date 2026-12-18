import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { TaskRowView } from "../../../tasks/_lib/to-task-view";
import { TasksList } from "./TasksList";

// A task row as toTaskView shapes it, with the parts the list reads.
const TASK = {
  id: "t1",
  title: "ZZ UX TEST task",
  status: "IN_PROGRESS",
  statusLabel: "In progress",
  statusTone: "blue",
  pipelineName: "ZZ Pipeline",
  stageLabel: "Review",
  ownerName: "ZZ UX TEST Owner",
  dueLabel: "3 Jan 2027",
  overdue: false,
};

// Renders the list with one row, changed by the given parts (none for an empty list).
const render = (show: "open" | "done" | "all", canCreate: boolean, over: Partial<TaskRowView> | null = null) =>
  renderToStaticMarkup(
    <TasksList rows={over ? [{ ...TASK, ...over } as TaskRowView] : []} show={show} canCreate={canCreate} />,
  );

describe("TasksList", () => {
  it("says No open tasks, with the New task hint, for an empty open view the person can create in", () => {
    const html = render("open", true);
    expect(html).toContain("No open tasks");
    expect(html).toContain("Use New task to start one.");
  });

  it("leaves the New task hint out when the person cannot create tasks", () => {
    const html = render("open", false);
    expect(html).toContain("No open tasks");
    expect(html).not.toContain("Use New task");
  });

  it("says No completed tasks yet for the done view", () => {
    expect(render("done", true)).toContain("No completed tasks yet");
  });

  it("says No tasks for this client yet for the all view", () => {
    expect(render("all", true)).toContain("No tasks for this client yet");
  });

  it("shows Overdue for a late task", () => {
    expect(render("open", true, { overdue: true })).toContain("Overdue");
  });

  it("shows Unassigned for a task with no owner", () => {
    expect(render("open", true, { ownerName: "Unassigned" })).toContain("Unassigned");
  });

  // Regression: a task made by hand belongs to the "Ad hoc tasks" pipeline, so it read "Ad hoc tasks · Stage" instead of "Ad hoc task".
  it("shows Ad hoc task for a task in the ad hoc pipeline", () => {
    const html = render("open", true, { pipelineName: "Ad hoc tasks" });
    expect(html).toContain("Ad hoc task");
    expect(html).not.toContain("Ad hoc tasks");
  });

  it("keeps the pipeline name on a completed task", () => {
    expect(render("done", true, { status: "COMPLETED", stageLabel: "Done", statusLabel: "Completed" })).toContain("ZZ Pipeline · Done");
  });

  it("shows Ad hoc task for a task with no pipeline", () => {
    expect(render("open", true, { pipelineName: "—" })).toContain("Ad hoc task");
  });

  it("links each task to its page", () => {
    expect(render("open", true, { id: "t9" })).toContain("/tasks/t9");
  });
});

describe("TasksList columns", () => {
  it("lets Task grow, keeps Assignee on one line and gives pipeline and stage its two-line box", () => {
    const html = render("open", false, {});
    const cell = (col: string) => new RegExp('<td[^>]*class="([^"]*)"[^>]*data-col="' + col + '"').exec(html)?.[1] ?? "";
    expect(cell("title")).toContain("w-grow");
    expect(cell("ownerName")).toContain("w-nowrap");
    expect(html).toContain('class="co-task-pipeline"');
    expect(html).toContain("ZZ Pipeline · Review");
  });
});
