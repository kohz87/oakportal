import { describe, expect, it } from "vitest";
import { TASK_ACTION_DONE_TEXT } from "./task-action-done-text";
import { TASK_ACTION_LABEL } from "./task-action-label";

describe("TASK_ACTION_DONE_TEXT", () => {
  it("has a message for every status button", () => {
    expect(Object.keys(TASK_ACTION_DONE_TEXT).sort()).toEqual(Object.keys(TASK_ACTION_LABEL).sort());
  });
  it("says what happened in plain words, with no codes", () => {
    for (const text of Object.values(TASK_ACTION_DONE_TEXT)) {
      expect(text).toMatch(/^[A-Z][a-z]/);
      expect(text).not.toMatch(/[A-Z]{3,}|_/);
    }
  });
});
