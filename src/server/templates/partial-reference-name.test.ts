import { describe, expect, it } from "vitest";
import { partialReferenceName } from "./partial-reference-name";

describe("partialReferenceName", () => {
  it("makes a dashed lower-case reference", () => {
    expect(partialReferenceName("Annual Return!")).toBe("annual-return");
    expect(partialReferenceName("  Kopi Lane -- Cover note ")).toBe("kopi-lane-cover-note");
  });
  it("puts partial- in front of a name that starts with a digit", () => {
    expect(partialReferenceName("2026 Notice")).toBe("partial-2026-notice");
    expect(partialReferenceName("123")).toBe("partial-123");
  });
  it("falls back to a random code when there are no Latin letters or digits", () => {
    expect(partialReferenceName("年度申报", () => "a1b2c3")).toBe("partial-a1b2c3");
    expect(partialReferenceName("!!!", () => "ffffff")).toBe("partial-ffffff");
    expect(partialReferenceName("年度申报")).toMatch(/^partial-[0-9a-f]{6}$/);
  });
  it("keeps room for a numeric suffix", () => {
    expect(partialReferenceName("a".repeat(150)).length).toBe(92);
  });
  it("keeps a digit-first long name within the limit with the prefix and a suffix", () => {
    const name = partialReferenceName("1".repeat(150));
    expect(name.startsWith("partial-1")).toBe(true);
    expect((name + "-999").length).toBeLessThanOrEqual(100);
  });
});
