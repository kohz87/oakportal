import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { assertFieldKeyChange } from "./assert-field-key-change";

const change = (next: string, extra: Partial<{ takenKeys: string[]; hasAnswers: boolean }> = {}) => ({
  current: "zz_old",
  next,
  takenKeys: [],
  hasAnswers: false,
  ...extra,
});

describe("assertFieldKeyChange", () => {
  it("allows the same key even with answers", () => {
    expect(() => assertFieldKeyChange({ current: "zz_old", next: "zz_old", takenKeys: [], hasAnswers: true })).not.toThrow();
  });

  it("refuses a key with spaces and capitals", () => {
    expect(() => assertFieldKeyChange(change("Full name"))).toThrow(ValidationError);
  });

  it("refuses a key another question uses", () => {
    expect(() => assertFieldKeyChange(change("zz_taken", { takenKeys: ["zz_taken"] }))).toThrow(ValidationError);
  });

  it("refuses a change while answers are stored, with that message", () => {
    const run = () => assertFieldKeyChange(change("zz_new", { hasAnswers: true }));
    expect(run).toThrow(ValidationError);
    expect(run).toThrow("Answers are already stored under this key. It cannot change while the form has responses or saved drafts.");
  });

  it("allows 64 characters and refuses 65", () => {
    expect(() => assertFieldKeyChange(change("a".repeat(64)))).not.toThrow();
    expect(() => assertFieldKeyChange(change("a".repeat(65)))).toThrow(ValidationError);
  });
});
