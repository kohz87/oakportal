import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TaskStatusActions } from "./TaskStatusActions";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../../actions/set-task-status-action", () => ({ setTaskStatusAction: vi.fn() }));
vi.mock("../../actions/cancel-task-action", () => ({ cancelTaskAction: vi.fn() }));
vi.mock("../../actions/mark-task-failed-action", () => ({ markTaskFailedAction: vi.fn() }));

describe("TaskStatusActions", () => {
  it("keeps Cancel task and Mark failed under More, after the everyday buttons", () => {
    const html = renderToStaticMarkup(<TaskStatusActions taskId="t1" status="IN_PROGRESS" />);
    const more = html.indexOf(">More<");
    expect(more).toBeGreaterThan(0);
    expect(html.indexOf("Pause")).toBeLessThan(more);
    expect(html.indexOf("Cancel task")).toBeGreaterThan(more);
    expect(html.indexOf("Mark failed")).toBeGreaterThan(more);
  });

  it("has no More menu for a task with nothing to cancel", () => {
    expect(renderToStaticMarkup(<TaskStatusActions taskId="t1" status="COMPLETED" />)).not.toContain(">More<");
  });
});
