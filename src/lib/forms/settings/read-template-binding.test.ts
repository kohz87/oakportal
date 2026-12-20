import { describe, expect, it } from "vitest";
import { readTemplateBinding } from "@/lib/forms/settings/read-template-binding";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

describe("readTemplateBinding", () => {
  it("gives null when there is no template", () => {
    expect(readTemplateBinding({})).toBeNull();
  });

  it("reads a full binding, with the three text fields as stored", () => {
    const stored = deepFreeze({
      template: {
        key: "zz-ux-test",
        version: 1,
        definitionHash: "zz",
        installedAt: "2026-12-01T00:00:00.000Z",
        lockedAt: null,
      },
    });
    expect(readTemplateBinding(stored)).toEqual({
      key: "zz-ux-test",
      version: 1,
      definitionHash: "zz",
      installedAt: "2026-12-01T00:00:00.000Z",
      lockedAt: null,
    });
  });

  it("gives null when the key is missing, blank or not text", () => {
    expect(readTemplateBinding({ template: { version: 1 } })).toBeNull();
    expect(readTemplateBinding({ template: { key: "   ", version: 1 } })).toBeNull();
    expect(readTemplateBinding({ template: { key: 5, version: 1 } })).toBeNull();
  });

  it.each([
    ["missing", undefined],
    ["a numeric text", "1"],
    ["a boolean", true],
    ["null", null],
    ["an infinite number", Number.POSITIVE_INFINITY],
  ])("gives null when the version is %s", (_label, version) => {
    const stored = version === undefined ? { key: "k" } : { key: "k", version };
    expect(readTemplateBinding({ template: stored })).toBeNull();
  });

  it.each([
    ["zero", 0, 0],
    ["two", 2, 2],
    ["a fraction", 1.5, 1.5],
  ])("keeps a finite version of %s", (_label, version, expected) => {
    expect(readTemplateBinding({ template: { key: "k", version } })?.version).toBe(expected);
  });

  it.each([
    ["definitionHash", "definitionHash"],
    ["installedAt", "installedAt"],
    ["lockedAt", "lockedAt"],
  ])("reads %s as trimmed text or null", (key, field) => {
    const base = { key: "k", version: 1 };
    expect(readTemplateBinding({ template: { ...base, [key]: " v " } })?.[field as "key"]).toBe("v");
    expect(readTemplateBinding({ template: { ...base, [key]: 5 } })?.[field as "key"]).toBeNull();
    expect(readTemplateBinding({ template: { ...base, [key]: "  " } })?.[field as "key"]).toBeNull();
    expect(readTemplateBinding({ template: base })?.[field as "key"]).toBeNull();
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives null for %j", (raw) => {
    expect(readTemplateBinding(deepFreeze(raw))).toBeNull();
  });

  it("gives null for a record full of garbage", () => {
    expect(readTemplateBinding(deepFreeze({ template: { key: [], version: "1" } }))).toBeNull();
  });
});
