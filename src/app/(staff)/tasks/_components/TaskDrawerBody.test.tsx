import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const LONG = "Z&Co_(Test)-".repeat(16);
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/tasks/get-task", () => ({
  getTask: async () => ({
    task: { id: "t1", title: "Task", status: "NOT_STARTED", pipeline: { name: "Onboarding" }, company: { name: LONG }, dueDate: null, owner: null, failureReason: null, createdAt: new Date(), updatedAt: new Date() },
    stages: [],
  }),
}));
vi.mock("../[id]/_components/StageList", () => ({ StageList: () => null }));
vi.mock("../[id]/_components/TaskFailureNote", () => ({ TaskFailureNote: () => null }));
vi.mock("./TaskDrawerActions", () => ({ TaskDrawerActions: () => null }));
vi.mock("./TaskDrawerClose", () => ({ TaskDrawerClose: () => null }));

import { TaskDrawerBody } from "./TaskDrawerBody";

describe("TaskDrawerBody", () => {
  it("cuts a very long company name in the header and keeps it whole as the hover title", async () => {
    const html = renderToStaticMarkup(await TaskDrawerBody({ taskId: "t1", closeHref: "/tasks" }));
    expect(html).toContain('class="clip-name"');
    expect(html).toContain('title="' + LONG.replace(/&/g, "&amp;") + '"');
  });
});
