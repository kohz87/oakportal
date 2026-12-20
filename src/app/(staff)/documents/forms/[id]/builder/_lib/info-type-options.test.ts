import { FORM_INPUT_TYPES } from "@/lib/forms/input-type";
import { describe, expect, it } from "vitest";
import { INFO_TYPE_OPTIONS } from "./info-type-options";

describe("INFO_TYPE_OPTIONS", () => {
  it("offers the seven information kinds, each a stored input type", () => {
    expect(INFO_TYPE_OPTIONS.map((option) => option.value)).toEqual([
      "info_text",
      "info_image",
      "info_url",
      "info_heading_1",
      "info_heading_2",
      "info_heading_3",
      "info_faq",
    ]);
    for (const option of INFO_TYPE_OPTIONS) expect(FORM_INPUT_TYPES).toContain(option.value);
  });
});
