import { describe, expect, it } from "vitest";
import { batchCountText } from "./batch-count-text";

describe("batchCountText", () => {
  it("says nothing while nothing is picked: the button says what to do", () => {
    expect([batchCountText(1, 0, 2), batchCountText(2, 3, 0)]).toEqual(["", ""]);
  });
  it("counts the documents on the first step, and what they make for the companies on the second", () => {
    expect(batchCountText(1, 1, 0)).toBe("1 document selected");
    expect(batchCountText(1, 3, 2)).toBe("3 documents selected");
    expect(batchCountText(2, 1, 1)).toBe("1 company selected, 1 document to make");
    expect(batchCountText(2, 2, 3)).toBe("3 companies selected, 6 documents to make");
  });
});
