import { describe, expect, it } from "vitest";
import { sharePointPickerKey } from "./share-point-picker-key";

describe("sharePointPickerKey", () => {
  it("changes with the company, so the picker starts again", () => {
    expect(sharePointPickerKey("company-a")).not.toBe(sharePointPickerKey("company-b"));
    expect(sharePointPickerKey("company-a")).not.toBe(sharePointPickerKey(null));
  });

  it("is the same before and after the envelope is saved, so the person keeps their place", () => {
    expect(sharePointPickerKey("company-a")).toBe(sharePointPickerKey("company-a"));
  });
});
