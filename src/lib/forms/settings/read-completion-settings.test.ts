import { describe, expect, it } from "vitest";
import { readCompletionSettings } from "@/lib/forms/settings/read-completion-settings";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

const DEFAULTS = {
  reviewStep: false,
  reviewTitle: null,
  reviewIntro: null,
  submitLabel: null,
  successTitle: null,
  successMessage: null,
  showPdfActions: true,
};

const TEXT_ROWS: Array<[string, number]> = [
  ["reviewTitle", 120],
  ["reviewIntro", 1000],
  ["submitLabel", 60],
  ["successTitle", 120],
  ["successMessage", 1000],
];

describe("readCompletionSettings", () => {
  it("gives the defaults when the section is missing", () => {
    expect(readCompletionSettings({})).toEqual(DEFAULTS);
  });

  it.each([
    ["a number", 1],
    ["a text", "true"],
    ["null", null],
    ["an array", [true]],
  ])("gives reviewStep false for %s", (_label, value) => {
    expect(readCompletionSettings({ completion: { reviewStep: value } }).reviewStep).toBe(false);
  });

  it("turns reviewStep on only when stored true", () => {
    expect(readCompletionSettings({ completion: { reviewStep: true } }).reviewStep).toBe(true);
  });

  it.each([
    ["a text", "false"],
    ["a number", 0],
    ["null", null],
  ])("keeps PDF actions shown for %s", (_label, value) => {
    expect(readCompletionSettings({ completion: { showPdfActions: value } }).showPdfActions).toBe(true);
  });

  it("hides PDF actions only when stored false", () => {
    expect(readCompletionSettings({ completion: { showPdfActions: false } }).showPdfActions).toBe(false);
  });

  it.each(TEXT_ROWS)("%s: missing, wrong type, too long and good values", (key, limit) => {
    const read = (completion: unknown) => readCompletionSettings({ completion })[key as keyof typeof DEFAULTS];
    expect(read({})).toBeNull();
    for (const bad of [5, true, [], {}, null]) expect(read({ [key]: bad })).toBeNull();
    expect(read({ [key]: "a".repeat(limit) })).toBe("a".repeat(limit));
    expect(read({ [key]: "a".repeat(limit + 1) })).toBe("a".repeat(limit));
    expect(read({ [key]: "  Hello  " })).toBe("Hello");
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives the defaults for %j", (raw) => {
    expect(readCompletionSettings(deepFreeze(raw))).toEqual(DEFAULTS);
  });

  it("gives the defaults for a section full of garbage", () => {
    const garbage = deepFreeze({ completion: { reviewStep: 1, showPdfActions: "no", reviewTitle: 9, submitLabel: "  " } });
    expect(readCompletionSettings(garbage)).toEqual(DEFAULTS);
  });
});
