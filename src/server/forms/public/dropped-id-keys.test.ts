import { describe, expect, it } from "vitest";
import { droppedIdKeys } from "./dropped-id-keys";

describe("droppedIdKeys", () => {
  it("lists the questions holding an ID dropped for an out-of-date page, not a mistyped one", () => {
    const answers = { a: [{ masked: "Saved ID dropped, asked again", cleared: true }], b: [{ masked: "Not valid, asked again", cleared: true }], c: ["x"] };
    expect([...droppedIdKeys(answers, ["a", "b", "c", "d"])]).toEqual(["a"]);
  });
});
