import { describe, expect, it } from "vitest";
import { BAD_INPUT_VALUE, markBadInput } from "./mark-bad-input";

describe("markBadInput", () => {
  it("replaces the blank a browser sends for typed text in a number box, and only for that control", () => {
    const data = new FormData();
    data.set("limitDays", "");
    data.set("other", "");
    data.set("sentAt", "");
    markBadInput(data, [
      { name: "limitDays", type: "number", validity: { badInput: true } },
      { name: "other", type: "number", validity: { badInput: false } },
      { name: "sentAt", type: "datetime-local", validity: { badInput: true } },
      { name: "", type: "number", validity: { badInput: true } },
      {},
    ]);
    expect(data.get("limitDays")).toBe(BAD_INPUT_VALUE);
    expect(data.get("other")).toBe("");
    expect(data.get("sentAt")).toBe("");
    expect([...data.keys()]).toEqual(["limitDays", "other", "sentAt"]);
  });
});
