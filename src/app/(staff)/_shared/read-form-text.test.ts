import { describe, expect, it } from "vitest";
import { readFormText } from "./read-form-text";

describe("readFormText", () => {
  it("trims the text of a field and gives an empty string when missing", () => {
    const formData = new FormData();
    formData.set("name", "  Holiday  ");
    expect(readFormText(formData, "name")).toBe("Holiday");
    expect(readFormText(formData, "absent")).toBe("");
  });
});
