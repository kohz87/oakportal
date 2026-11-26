import { describe, expect, it } from "vitest";
import { echoFormValues } from "./echo-form-values";

describe("echoFormValues", () => {
  it("copies the text fields of a form", () => {
    const data = new FormData();
    data.set("name", "Harbourline Logistics Pte. Ltd.");
    data.set("fye", "3-31");
    expect(echoFormValues(data)).toEqual({ name: "Harbourline Logistics Pte. Ltd.", fye: "3-31" });
  });
});
