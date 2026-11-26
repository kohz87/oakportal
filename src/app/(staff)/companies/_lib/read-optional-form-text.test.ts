import { describe, expect, it } from "vitest";
import { readOptionalFormText } from "./read-optional-form-text";

describe("readOptionalFormText", () => {
  it("trims text and turns blank or missing fields into null", () => {
    const data = new FormData();
    data.set("a", "  Kopi Lane ");
    data.set("b", "   ");
    expect(readOptionalFormText(data, "a")).toBe("Kopi Lane");
    expect(readOptionalFormText(data, "b")).toBeNull();
    expect(readOptionalFormText(data, "c")).toBeNull();
  });
});
