import { describe, expect, it } from "vitest";
import { formText } from "./form-text";

describe("formText", () => {
  it("reads blank text as not given", () => {
    const data = new FormData();
    data.set("contactId", "   ");
    data.set("name", "  Kopi Lane  ");
    expect(formText(data, "contactId")).toBeUndefined();
    expect(formText(data, "name")).toBe("Kopi Lane");
    expect(formText(data, "missing")).toBeUndefined();
  });
});
