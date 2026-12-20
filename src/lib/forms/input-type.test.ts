import { describe, expect, it } from "vitest";
import { FORM_INPUT_TYPES, readInputType } from "@/lib/forms/input-type";

// Oakcloud's shortInputTypeSchema (src/lib/validations/form-builder.ts), written out here so a drift fails the test.
const OAKCLOUD_INPUT_TYPES = [
  "text",
  "email",
  "phone",
  "number",
  "date",
  "time_timezone",
  "shareholding_list",
  "position_list",
  "info_text",
  "info_image",
  "info_url",
  "info_heading_1",
  "info_heading_2",
  "info_heading_3",
  "info_faq",
  "repeat_start",
  "repeat_end",
  "block_divider",
];

// The inputType values of the live forms (LIVE-KEYS.md), null included as one value.
const LIVE_INPUT_TYPES = [
  null,
  "text",
  "info_text",
  "info_heading_2",
  "date",
  "number",
  "repeat_start",
  "repeat_end",
  "email",
  "info_heading_3",
  "phone",
  "info_faq",
  "time_timezone",
  "shareholding_list",
  "info_heading_1",
  "position_list",
];

describe("readInputType", () => {
  it.each(FORM_INPUT_TYPES)("returns %s for itself", (value) => {
    expect(readInputType(value)).toBe(value);
  });

  it("has the 18 input types of Oakcloud", () => {
    expect(FORM_INPUT_TYPES).toHaveLength(18);
  });

  it.each(OAKCLOUD_INPUT_TYPES)("has Oakcloud's %s", (value) => {
    expect(FORM_INPUT_TYPES).toContain(value);
    expect(readInputType(value)).toBe(value);
  });

  it("reads every live form inputType value: null gives null, the others return themselves", () => {
    for (const value of LIVE_INPUT_TYPES) {
      expect(readInputType(value)).toBe(value);
    }
  });

  it.each(["TEXT", " text", "info_unknown", "", "text "])("gives null for %j (no folding or trimming)", (raw) => {
    expect(readInputType(raw)).toBeNull();
  });

  it.each([5, true, {}, [], undefined])("gives null for a non-string %j", (raw) => {
    expect(readInputType(raw)).toBeNull();
  });
});
