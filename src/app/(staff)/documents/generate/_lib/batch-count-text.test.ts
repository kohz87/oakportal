import { describe, expect, it } from "vitest";
import { batchCountText } from "./batch-count-text";

describe("batchCountText", () => {
  it("says nothing is chosen before a template is added", () => {
    expect(batchCountText(0, 0)).toBe("Nothing chosen yet");
  });
  it("counts the templates, not 0 documents, while no company is picked", () => {
    expect(batchCountText(1, 0)).toBe("1 template chosen · pick a company next");
    expect(batchCountText(3, 0)).toBe("3 templates chosen · pick a company next");
  });
  it("counts templates times companies once both are chosen", () => {
    expect(batchCountText(1, 1)).toBe("1 document");
    expect(batchCountText(2, 3)).toBe("6 documents");
  });
});
