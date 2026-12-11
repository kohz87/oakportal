import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const LONG = "Z&Co_(Test)-".repeat(16);
const state = vi.hoisted(() => ({ status: "NOT_STARTED", dueDate: null as Date | null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/tasks/get-task", () => ({
  getTask: async () => ({
    task: { id: "t1", title: "Task", status: state.status, pipeline: { name: "Onboarding" }, company: { name: LONG }, dueDate: state.dueDate, owner: null, failureReason: null, createdAt: new Date(), updatedAt: new Date() },
    stages: [],
  }),
}));
vi.mock("../[id]/_components/StageList", () => ({ StageList: () => null }));
vi.mock("../[id]/_components/TaskFailureNote", () => ({ TaskFailureNote: () => null }));
vi.mock("./TaskDrawerActions", () => ({ TaskDrawerActions: () => null }));
vi.mock("./TaskDrawerClose", () => ({ TaskDrawerClose: () => null }));

import { TaskDrawerBody } from "./TaskDrawerBody";

describe("TaskDrawerBody", () => {
  beforeEach(() => {
    state.status = "NOT_STARTED";
    state.dueDate = null;
  });

  it("cuts a very long company name in the header and keeps it whole as the hover title", async () => {
    const html = renderToStaticMarkup(await TaskDrawerBody({ taskId: "t1", closeHref: "/tasks" }));
    expect(html).toContain('class="clip-name"');
    expect(html).toContain('title="' + LONG.replace(/&/g, "&amp;") + '"');
  });

  it("says Overdue beside the status of a late task, not of a completed one", async () => {
    state.dueDate = new Date("2020-01-01T00:00:00Z");
    expect(renderToStaticMarkup(await TaskDrawerBody({ taskId: "t1", closeHref: "/tasks" }))).toContain(">Overdue<");
    state.status = "COMPLETED";
    expect(renderToStaticMarkup(await TaskDrawerBody({ taskId: "t1", closeHref: "/tasks" }))).not.toContain(">Overdue<");
  });
});
