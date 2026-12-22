import { describe, expect, it } from "vitest";
import { renderTaskTitle } from "./render-task-title";
import { taskTitleProblem } from "./task-title-problem";

describe("renderTaskTitle", () => {
  const values = { "form.title": "ZZ UX TEST Intake", "answer.company_name": "ZZ UX TEST Pte Ltd", "company.name": "ZZ UX TEST Co" };

  it("fills the names it is given", () => {
    expect(renderTaskTitle("{{form.title}}: {{answer.company_name}}", values, "Pipe")).toBe("ZZ UX TEST Intake: ZZ UX TEST Pte Ltd");
  });

  it("leaves a name with no value blank and tidies the spaces", () => {
    expect(renderTaskTitle("{{form.title}} -  {{answer.missing}}  end", values, "Pipe")).toBe("ZZ UX TEST Intake - end");
  });

  it("removes line breaks and caps the length", () => {
    expect(renderTaskTitle("a\n\nb\tc", {}, "Pipe")).toBe("a b c");
    expect(renderTaskTitle("x".repeat(400), {}, "Pipe")).toHaveLength(300);
  });

  it("takes the fallback when the result is empty", () => {
    expect(renderTaskTitle("  {{answer.none}} ", {}, "ZZ UX TEST Pipeline")).toBe("ZZ UX TEST Pipeline");
    expect(renderTaskTitle("", {}, "ZZ UX TEST Pipeline")).toBe("ZZ UX TEST Pipeline");
  });
});

describe("taskTitleProblem", () => {
  it("accepts an empty title and the known names", () => {
    expect(taskTitleProblem("")).toBeNull();
    expect(taskTitleProblem("{{form.title}}: {{answer.company_name}} {{company.name}}")).toBeNull();
  });

  it("refuses a name it does not know", () => {
    expect(taskTitleProblem("{{form.secret}}")).toContain("form.secret");
    expect(taskTitleProblem("{{answer.}}")).not.toBeNull();
  });

  it("refuses a title over the length limit", () => {
    expect(taskTitleProblem("x".repeat(301))).not.toBeNull();
  });
});
