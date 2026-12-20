import { describe, expect, it } from "vitest";
import { fieldSetupPatchSchema } from "./field-setup-patch-schema";

describe("fieldSetupPatchSchema", () => {
  it("accepts an empty patch", () => {
    expect(fieldSetupPatchSchema.safeParse({}).success).toBe(true);
  });

  it("refuses a key with a space", () => {
    expect(fieldSetupPatchSchema.safeParse({ key: "Bad Key" }).success).toBe(false);
  });

  it("refuses a key of 65 characters and accepts 64", () => {
    expect(fieldSetupPatchSchema.safeParse({ key: "a".repeat(65) }).success).toBe(false);
    expect(fieldSetupPatchSchema.safeParse({ key: "a".repeat(64) }).success).toBe(true);
  });

  it("refuses 51 FAQ items", () => {
    const items = Array.from({ length: 51 }, (_, n) => ({ id: "i" + n, header: "Q", bodyHtml: "<p>A</p>" }));
    expect(fieldSetupPatchSchema.safeParse({ info: { faqItems: items } }).success).toBe(false);
  });

  it("refuses an unknown property", () => {
    expect(fieldSetupPatchSchema.safeParse({ rules: [] }).success).toBe(false);
  });

  it("accepts a null default value, which clears it", () => {
    expect(fieldSetupPatchSchema.safeParse({ defaultValue: null }).success).toBe(true);
  });
});
