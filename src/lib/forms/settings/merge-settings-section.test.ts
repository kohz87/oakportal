import { describe, expect, it } from "vitest";
import { mergeSettingsSection } from "@/lib/forms/settings/merge-settings-section";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

describe("mergeSettingsSection", () => {
  it("keeps the stored keys and sets the patch keys", () => {
    expect(mergeSettingsSection({ a: 1, b: 2 }, { b: 3, c: 4 })).toEqual({ a: 1, b: 3, c: 4 });
  });

  it("removes a key when the patch gives null", () => {
    expect(mergeSettingsSection({ a: 1, b: 2 }, { b: null })).toEqual({ a: 1 });
  });

  it("ignores an undefined patch value", () => {
    expect(mergeSettingsSection({ a: 1 }, { a: undefined })).toEqual({ a: 1 });
  });

  it("keeps unknown stored keys", () => {
    expect(mergeSettingsSection({ enabled: false, custom: { deep: 1 } }, { enabled: true })).toEqual({
      enabled: true,
      custom: { deep: 1 },
    });
  });

  it.each(["junk", [], null, undefined, 42])("treats a stored %j as an empty section", (stored) => {
    expect(mergeSettingsSection(stored, { a: 1 })).toEqual({ a: 1 });
  });

  it("does not change the stored section or the patch, and returns new objects", () => {
    const stored = deepFreeze({ list: ["a"], n: 1 });
    const patch = deepFreeze({ list: ["b"] });
    const out = mergeSettingsSection(stored, patch);
    expect(out).toEqual({ list: ["b"], n: 1 });
    expect(out).not.toBe(stored);
    expect(out.list).not.toBe(patch.list);
    expect(stored).toEqual({ list: ["a"], n: 1 });
  });

  it("gives an equal copy for an empty patch", () => {
    const stored = { a: { b: 1 } };
    const out = mergeSettingsSection(stored, {});
    expect(out).toEqual(stored);
    expect(out).not.toBe(stored);
  });
});
