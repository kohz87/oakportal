import { describe, expect, it } from "vitest";
import { readDraftSettings } from "@/lib/forms/settings/read-draft-settings";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

describe("readDraftSettings", () => {
  it("gives off and 14 days when the section is missing", () => {
    expect(readDraftSettings({})).toEqual({ enabled: false, autoDeleteDays: 14 });
  });

  it.each([
    ["the text true", "true"],
    ["a number 1", 1],
    ["null", null],
    ["an array", [true]],
  ])("keeps drafts off for enabled as %s", (_label, value) => {
    expect(readDraftSettings({ drafts: { enabled: value } }).enabled).toBe(false);
  });

  it("turns drafts on only when stored true", () => {
    expect(readDraftSettings({ drafts: { enabled: true } }).enabled).toBe(true);
    expect(readDraftSettings({ drafts: { enabled: false } }).enabled).toBe(false);
  });

  it.each([
    ["missing", undefined, 14],
    ["a non-numeric text", "x", 14],
    ["a boolean", true, 14],
    ["an array", [30], 14],
    ["null", null, 14],
    ["NaN", Number.NaN, 14],
    ["below the minimum, 0", 0, 1],
    ["the minimum, 1", 1, 1],
    ["a fraction below 8, 7.9", 7.9, 7],
    ["a numeric text", "30", 30],
    ["the maximum, 365", 365, 365],
    ["above the maximum, 366", 366, 365],
    ["far above the maximum, 400", 400, 365],
  ])("autoDeleteDays for %s gives %i", (_label, value, expected) => {
    const stored = value === undefined ? {} : { autoDeleteDays: value };
    expect(readDraftSettings({ drafts: stored }).autoDeleteDays).toBe(expected);
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives the defaults for %j", (raw) => {
    expect(readDraftSettings(deepFreeze(raw))).toEqual({ enabled: false, autoDeleteDays: 14 });
  });

  it("gives the defaults for a section full of garbage", () => {
    expect(readDraftSettings(deepFreeze({ drafts: { enabled: 1, autoDeleteDays: {} } }))).toEqual({
      enabled: false,
      autoDeleteDays: 14,
    });
  });
});
