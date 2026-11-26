import { describe, expect, it } from "vitest";
import { readParameterFields } from "./read-parameter-fields";

describe("readParameterFields", () => {
  it("keeps only the parameter fields, without the prefix", () => {
    const formData = new FormData();
    formData.append("param.due-day", "30");
    formData.append("param.reminder", "");
    formData.append("variantId", "v1");
    expect(readParameterFields(formData)).toEqual({ "due-day": "30", reminder: "" });
  });
});
