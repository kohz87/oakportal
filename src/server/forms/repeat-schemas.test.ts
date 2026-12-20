import { describe, expect, it } from "vitest";
import { saveRepeatSectionSchema } from "./repeat-schemas";

const valid = { formId: "f", fieldId: "dirs", title: "Directors", addLabel: "", itemLabel: "", minItems: 1, maxItems: null, totalFieldKey: "", totalLabel: "", totalSuffix: "", totalTarget: null };

describe("saveRepeatSectionSchema", () => {
  it("accepts the plain settings", () => {
    expect(saveRepeatSectionSchema.safeParse(valid).success).toBe(true);
  });

  it("refuses a blank title with the plain sentence", () => {
    const result = saveRepeatSectionSchema.safeParse({ ...valid, title: "  " });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Give the section a title.");
  });

  it("keeps the fewest entries between 1 and 50", () => {
    expect(saveRepeatSectionSchema.safeParse({ ...valid, minItems: 0 }).success).toBe(false);
    expect(saveRepeatSectionSchema.safeParse({ ...valid, minItems: 51 }).success).toBe(false);
  });

  it("leaves the most-entries check to the service, not the schema", () => {
    expect(saveRepeatSectionSchema.safeParse({ ...valid, minItems: 3, maxItems: 2 }).success).toBe(true);
  });
});
