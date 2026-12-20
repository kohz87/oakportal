import { describe, expect, it } from "vitest";
import { nextCopyTitle } from "./next-copy-title";

describe("nextCopyTitle", () => {
  it("adds (copy) when no copy exists yet", () => {
    expect(nextCopyTitle("ZZ UX TEST Choices", ["ZZ UX TEST Choices"])).toBe("ZZ UX TEST Choices (copy)");
  });

  it("moves on to (copy 2) when (copy) is taken", () => {
    expect(nextCopyTitle("Form X", ["Form X", "Form X (copy)"])).toBe("Form X (copy 2)");
  });

  it("moves on to (copy 3) when (copy) and (copy 2) are taken", () => {
    expect(nextCopyTitle("Form X", ["Form X (copy)", "Form X (copy 2)"])).toBe("Form X (copy 3)");
  });

  it("compares taken names ignoring case", () => {
    expect(nextCopyTitle("Form X", ["form x (COPY)"])).toBe("Form X (copy 2)");
  });

  it("keeps a 200-character name within the limit and ends it with the suffix", () => {
    const title = "A".repeat(200);
    const copy = nextCopyTitle(title, [title]);
    expect(copy.length).toBeLessThanOrEqual(200);
    expect(copy.endsWith(" (copy)")).toBe(true);
  });
});
