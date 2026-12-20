import { describe, expect, it } from "vitest";
import { mergePageAnswers } from "./merge-page-answers";

describe("mergePageAnswers", () => {
  it("the page key from the post wins over the stored value, also when the post is blank", () => {
    expect(mergePageAnswers(["name"], { name: "New" }, { name: "Old" })).toEqual({ name: "New" });
    expect(mergePageAnswers(["name"], { name: "" }, { name: "Old" })).toEqual({ name: "" });
  });
  it("other keys come from the draft", () => {
    expect(mergePageAnswers(["email"], { email: "a@b.test" }, { name: "Kept" })).toEqual({ name: "Kept", email: "a@b.test" });
  });
  it("an ID object and a cleared marker are not copied", () => {
    const merged = mergePageAnswers([], {}, { id: { masked: "S***123A", encrypted: "x" }, gone: { cleared: true }, name: "Kept" });
    expect(merged).toEqual({ name: "Kept" });
  });
  it("array answers and other stored shapes are copied", () => {
    const merged = mergePageAnswers([], {}, { tags: ["a", "b"], time: { time: "09:30", timezone: "Asia/Singapore" }, choice: { value: "other", detailText: "Typed" } });
    expect(merged).toEqual({ tags: ["a", "b"], time: { time: "09:30", timezone: "Asia/Singapore" }, choice: { value: "other", detailText: "Typed" } });
  });
  it("a null stored draft gives the posted answers only", () => {
    expect(mergePageAnswers(["name"], { name: "A" }, null)).toEqual({ name: "A" });
  });
  it("a key in neither the page nor the draft is absent", () => {
    expect(mergePageAnswers(["name"], {}, {})).toEqual({});
  });
  it("regression: a stored time on another page survives a page post", () => {
    const merged = mergePageAnswers(["name"], { name: "A" }, { time: { time: "09:30", timezone: "Asia/Singapore" } });
    expect(merged.time).toEqual({ time: "09:30", timezone: "Asia/Singapore" });
  });
});
