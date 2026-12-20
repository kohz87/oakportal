import { describe, expect, it } from "vitest";
import { answerTypeSchema, rulesPatchSchema } from "./rules-patch-schema";

describe("rulesPatchSchema", () => {
  it("refuses an unknown key", () => {
    expect(rulesPatchSchema.safeParse({ notAKey: 1 }).success).toBe(false);
  });

  it("accepts null to clear a key", () => {
    expect(rulesPatchSchema.safeParse({ minLength: null, minDate: null }).success).toBe(true);
  });

  it("refuses a date bound that is not today or a day", () => {
    expect(rulesPatchSchema.safeParse({ minDate: "yesterday" }).success).toBe(false);
  });

  it("refuses an upload size above 100 MB", () => {
    expect(rulesPatchSchema.safeParse({ maxFileSizeMb: 101 }).success).toBe(false);
  });

  it("lists the answer types", () => {
    expect(answerTypeSchema.safeParse("phone").success).toBe(true);
    expect(answerTypeSchema.safeParse("shareholding_list").success).toBe(false);
  });
});
