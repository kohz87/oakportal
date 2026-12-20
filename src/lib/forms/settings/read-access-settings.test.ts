import { describe, expect, it } from "vitest";
import { readAccessSettings } from "@/lib/forms/settings/read-access-settings";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

describe("readAccessSettings", () => {
  it("gives open access and no closing time when both are missing", () => {
    expect(readAccessSettings({})).toEqual({ acceptingResponses: true, closesAt: null });
  });

  it.each([
    ["a text", "yes"],
    ["a number", 0],
    ["null", null],
    ["an array", []],
  ])("gives open access when acceptingResponses is %s", (_label, value) => {
    expect(readAccessSettings({ acceptingResponses: value }).acceptingResponses).toBe(true);
  });

  it("keeps a stored false and a stored true", () => {
    expect(readAccessSettings({ acceptingResponses: false }).acceptingResponses).toBe(false);
    expect(readAccessSettings({ acceptingResponses: true }).acceptingResponses).toBe(true);
  });

  it("reads a closing time as a Date", () => {
    const parsed = readAccessSettings({ closesAt: "2026-12-01T00:00:00Z" });
    expect(parsed.closesAt?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });

  it.each([
    ["an invalid text", "not a date"],
    ["a number", 1767225600000],
    ["a blank text", "   "],
    ["an array", ["2026-12-01T00:00:00Z"]],
    ["null", null],
  ])("gives no closing time for %s", (_label, closesAt) => {
    expect(readAccessSettings({ closesAt }).closesAt).toBeNull();
  });

  it("returns a past closing time as a Date (access is worked out elsewhere)", () => {
    expect(readAccessSettings({ closesAt: "2020-01-01T00:00:00Z" }).closesAt?.getUTCFullYear()).toBe(2020);
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives the defaults for %j", (raw) => {
    expect(readAccessSettings(deepFreeze(raw))).toEqual({ acceptingResponses: true, closesAt: null });
  });

  it("gives defaults for a record full of garbage", () => {
    const garbage = deepFreeze({ acceptingResponses: "no", closesAt: 5 });
    expect(readAccessSettings(garbage)).toEqual({ acceptingResponses: true, closesAt: null });
  });
});
