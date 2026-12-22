import { describe, expect, it } from "vitest";
import { startTaskSentence } from "./start-task-sentence";

describe("startTaskSentence", () => {
  it("names the pipeline, the title and the due date in plain words", () => {
    expect(startTaskSentence({ pipelineName: "ZZ UX TEST Onboarding", titleTemplate: "{{answer.client_name}}", dueInDays: 1 })).toBe(
      "Then start a task from ZZ UX TEST Onboarding, titled {{answer.client_name}}, due 1 day later. People then work through its stages.",
    );
  });

  it("works with no title, no due date and no pipeline name", () => {
    expect(startTaskSentence({ pipelineName: null, titleTemplate: "", dueInDays: null })).toBe("Then start a task. People then work through its stages.");
  });
});
