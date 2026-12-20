import { describe, expect, it } from "vitest";
import { entryIdStamps } from "./entry-id-stamps";
import type { PublicFormField } from "./public-form-view";

const f = (key: string, over: Record<string, unknown> = {}) => ({ key, type: "SHORT_TEXT", inputType: null, ...over }) as unknown as PublicFormField;
const fields = [f("dirs", { type: "PAGE_BREAK", inputType: "repeat_start" }), f("nric"), f("dirs_end", { type: "PAGE_BREAK", inputType: "repeat_end" })];

describe("entryIdStamps", () => {
  it("gives each section a stamp, empty with no saved ID and not empty with one", () => {
    expect(entryIdStamps(fields, {})).toEqual({ dirs: "" });
    expect(entryIdStamps(fields, { nric: [{ masked: "S••••", encrypted: "x" }] }).dirs).not.toBe("");
  });
});
