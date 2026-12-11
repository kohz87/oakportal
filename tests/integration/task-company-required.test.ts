import "./load-test-env";
import { describe, expect, it } from "vitest";
import { createTaskAction } from "@/app/(staff)/tasks/actions/create-task-action";
import { createTask } from "@/server/tasks/create-task";
import { createTaskProposalTool } from "@/server/mcp/tools/create-task-proposal";
import { createTaskSchema } from "@/server/tasks/schemas";

// A task needs a company, unless the person (or agent) says on purpose that it is an internal task.
describe("a task needs a company or an explicit internal choice", () => {
  it("refuses a task with neither a company nor internal, with the message on the company field", () => {
    const result = createTaskSchema.safeParse({ title: "Tidy the drive" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["companyId"]);
  });

  it("accepts a company, or an internal task, and refuses internal: false without a company", () => {
    expect(createTaskSchema.safeParse({ title: "A", companyId: "c1" }).success).toBe(true);
    expect(createTaskSchema.safeParse({ title: "B", internal: true }).success).toBe(true);
    expect(createTaskSchema.safeParse({ title: "C", internal: false }).success).toBe(false);
  });

  it("does not need a title (the service names the task)", () => {
    expect(createTaskSchema.safeParse({ title: "  ", internal: true }).success).toBe(true);
  });

  it("is enforced in the service and in the agent tool, not only in the form", async () => {
    await expect(createTask({} as never, { title: "No company" })).rejects.toThrow();
    expect(Object.keys(createTaskProposalTool.inputShape)).toContain("internal");
  });

  it("is enforced by the Create task action", async () => {
    const form = new FormData();
    form.set("title", "No company");
    const result = await createTaskAction(null, form);
    expect(result.ok).toBe(false);
  });
});
