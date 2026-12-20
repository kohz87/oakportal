import { describe, expect, it } from "vitest";
import { readSaveAndContinue } from "@/lib/forms/settings/read-save-and-continue";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

describe("readSaveAndContinue", () => {
  it("gives false when saveAndContinue is false, even if drafts.enabled is true", () => {
    expect(readSaveAndContinue(deepFreeze({ saveAndContinue: false, drafts: { enabled: true } }))).toBe(false);
  });

  it("gives true when saveAndContinue is true, even if drafts.enabled is false", () => {
    expect(readSaveAndContinue(deepFreeze({ saveAndContinue: true, drafts: { enabled: false } }))).toBe(true);
  });

  it("follows drafts.enabled when saveAndContinue is missing (false)", () => {
    expect(readSaveAndContinue(deepFreeze({ drafts: { enabled: false } }))).toBe(false);
  });

  it("follows drafts.enabled when saveAndContinue is missing (true)", () => {
    expect(readSaveAndContinue(deepFreeze({ drafts: { enabled: true } }))).toBe(true);
  });

  it("gives true when neither key is present", () => {
    expect(readSaveAndContinue(deepFreeze({ hideLogo: true }))).toBe(true);
  });

  it("treats a wrong-typed saveAndContinue as missing, so drafts.enabled decides", () => {
    expect(readSaveAndContinue(deepFreeze({ saveAndContinue: "no", drafts: { enabled: false } }))).toBe(false);
    expect(readSaveAndContinue(deepFreeze({ saveAndContinue: "no" }))).toBe(true);
  });

  it("treats a wrong-typed drafts.enabled as missing", () => {
    expect(readSaveAndContinue(deepFreeze({ drafts: { enabled: "false" } }))).toBe(true);
    expect(readSaveAndContinue(deepFreeze({ drafts: { enabled: 0 } }))).toBe(true);
  });

  it.each([null, undefined, "text", 42, [], { saveAndContinue: null, drafts: [] }])(
    "never throws and gives true for %j",
    (raw) => {
      expect(readSaveAndContinue(deepFreeze(raw))).toBe(true);
    },
  );
});
