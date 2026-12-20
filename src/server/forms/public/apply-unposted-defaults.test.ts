import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { applyUnpostedDefaults } from "./apply-unposted-defaults";
import type { PublicFormField } from "./public-form-view";

function field(key: string, type: string, rules: Record<string, unknown>): PublicFormField {
  return { id: key, key, type, label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], validation: readFieldValidation(rules) };
}

describe("applyUnpostedDefaults", () => {
  it("gives a hidden question with no answer its default", () => {
    expect(applyUnpostedDefaults([field("src", "HIDDEN", { defaultValue: "ZZ made-up" })], {}, "2026-12-20")).toEqual({ src: "ZZ made-up" });
  });
  it("keeps an answer the hidden question already has, and leaves visible questions alone", () => {
    const fields = [field("src", "HIDDEN", { defaultValue: "ZZ made-up" }), field("name", "SHORT_TEXT", { defaultValue: "Ana" })];
    expect(applyUnpostedDefaults(fields, { src: "kept" }, "2026-12-20")).toEqual({ src: "kept" });
  });
  it("gives a read-only question its default, as the old product did, and a read-only date that is always today gets today", () => {
    const locked = { ...field("fixed", "SHORT_TEXT", { defaultValue: "Ordinary" }), isReadOnly: true };
    const day = { ...field("on", "SHORT_TEXT", { alwaysDefaultToday: true }), isReadOnly: true, inputType: "date" };
    expect(applyUnpostedDefaults([locked, day], {}, "2026-12-20")).toEqual({ fixed: "Ordinary", on: "2026-12-20" });
  });
  it("fills every entry of a section: a read-only question's blank slots get its default, a section with no list has one entry", () => {
    const mark = (key: string, inputType: string) => ({ ...field(key, "PAGE_BREAK", {}), inputType });
    const locked = { ...field("fixed", "SHORT_TEXT", { defaultValue: "Ordinary" }), isReadOnly: true };
    const fields = [mark("dirs", "repeat_start"), field("name", "SHORT_TEXT", {}), locked, mark("dirs_end", "repeat_end")];
    expect(applyUnpostedDefaults(fields, { name: ["A", "B"] }, "2026-12-20")).toEqual({ name: ["A", "B"], fixed: ["Ordinary", "Ordinary"] });
    expect(applyUnpostedDefaults(fields, { name: ["A", "B"], fixed: ["Own", ""] }, "2026-12-20").fixed).toEqual(["Own", "Ordinary"]);
    expect(applyUnpostedDefaults(fields, {}, "2026-12-20").fixed).toEqual(["Ordinary"]);
  });
  it("pads a saved list that is one slot short (an entry added since the last save) with the default", () => {
    const mark = (key: string, inputType: string) => ({ ...field(key, "PAGE_BREAK", {}), inputType });
    const locked = { ...field("fixed", "SHORT_TEXT", { defaultValue: "Ordinary" }), isReadOnly: true };
    const fields = [mark("dirs", "repeat_start"), field("name", "SHORT_TEXT", {}), locked, mark("dirs_end", "repeat_end")];
    expect(applyUnpostedDefaults(fields, { name: ["A", "B"], fixed: ["Own"] }, "2026-12-20").fixed).toEqual(["Own", "Ordinary"]);
  });
});
