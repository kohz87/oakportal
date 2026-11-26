import { describe, expect, it } from "vitest";
import { formFlag } from "./form-flag";

describe("formFlag", () => {
  it("reads a ticked checkbox as true", () => {
    const data = new FormData();
    data.set("isPrimary", "on");
    expect(formFlag(data, "isPrimary")).toBe(true);
    expect(formFlag(data, "isPoc")).toBe(false);
  });
});
