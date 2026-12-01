import { describe, expect, it } from "vitest";
import { revealReasonSchema } from "./reveal-reason-schema";

describe("revealReasonSchema", () => {
  it("trims and accepts 5 to 200 characters", () => {
    expect(revealReasonSchema.parse("  Filing with ACRA  ")).toBe("Filing with ACRA");
    expect(revealReasonSchema.safeParse("abcde").success).toBe(true);
    expect(revealReasonSchema.safeParse("a".repeat(200)).success).toBe(true);
  });

  it("rejects a missing, blank, short or long reason", () => {
    expect(revealReasonSchema.safeParse(undefined).success).toBe(false);
    expect(revealReasonSchema.safeParse("      ").success).toBe(false);
    expect(revealReasonSchema.safeParse("abcd").success).toBe(false);
    expect(revealReasonSchema.safeParse("  abcd  ").success).toBe(false);
    expect(revealReasonSchema.safeParse("a".repeat(201)).success).toBe(false);
  });
});
