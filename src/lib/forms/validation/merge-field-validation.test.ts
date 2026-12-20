import { describe, expect, it } from "vitest";
import { mergeFieldValidation } from "@/lib/forms/validation/merge-field-validation";

const STORED = Object.freeze({
  maxLength: 80,
  allowedMimeTypes: ["image/png"],
  minDateOffsetDaysWhen: { fieldKey: "a", equals: "b", offsetDays: 2 },
  somethingNew: { keep: [1, 2] },
});

describe("mergeFieldValidation", () => {
  it("changes only the patched keys and keeps every other stored key exactly", () => {
    const out = mergeFieldValidation(STORED, { maxLength: 120 });
    expect(out).toEqual({ ...STORED, maxLength: 120 });
  });

  it("takes arrays and objects as values", () => {
    const out = mergeFieldValidation(STORED, { allowedMimeTypes: ["application/pdf", "image/png"], repeatSummaryFieldKeys: ["a"] });
    expect(out.allowedMimeTypes).toEqual(["application/pdf", "image/png"]);
    expect(out.repeatSummaryFieldKeys).toEqual(["a"]);
    expect(out.somethingNew).toEqual({ keep: [1, 2] });
  });

  it("removes a key patched with null, and leaves a key patched with undefined", () => {
    const out = mergeFieldValidation(STORED, { maxLength: null, allowedMimeTypes: undefined });
    expect("maxLength" in out).toBe(false);
    expect(out.allowedMimeTypes).toEqual(["image/png"]);
  });

  it("does not change its arguments, and copies what it returns", () => {
    const patch = { list: [1] };
    const out = mergeFieldValidation(STORED, patch);
    (out.list as number[]).push(2);
    (out.somethingNew as { keep: number[] }).keep.push(3);
    expect(patch.list).toEqual([1]);
    expect(STORED.somethingNew.keep).toEqual([1, 2]);
  });

  it.each([null, undefined, "text", 5, []])("treats a stored %j as empty", (stored) => {
    expect(mergeFieldValidation(stored, { min: 1 })).toEqual({ min: 1 });
  });

  it("with an empty patch returns an equal copy", () => {
    const out = mergeFieldValidation(STORED, {});
    expect(out).toEqual(STORED);
    expect(out).not.toBe(STORED);
  });
});
