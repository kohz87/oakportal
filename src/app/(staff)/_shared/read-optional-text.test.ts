import { describe, expect, it } from "vitest";
import { readOptionalText } from "./read-optional-text";

describe("readOptionalText", () => {
  it("returns null for a blank field", () => {
    const formData = new FormData();
    formData.set("description", " ");
    expect(readOptionalText(formData, "description")).toBeNull();
    formData.set("description", "Note");
    expect(readOptionalText(formData, "description")).toBe("Note");
  });
});
