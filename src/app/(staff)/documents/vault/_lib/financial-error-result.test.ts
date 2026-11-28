import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { financialErrorResult } from "./financial-error-result";

describe("financialErrorResult", () => {
  it("shows an application error and adds the first field message", () => {
    expect(financialErrorResult(new ValidationError("Enter the total before approving.", { total: ["Enter the total."] }))).toEqual({
      ok: false,
      message: "Enter the total before approving. Enter the total.",
    });
  });

  it("hides anything that is not an application error", () => {
    expect(financialErrorResult(new Error("connection string leaked"))).toEqual({ ok: false, message: expect.stringMatching(/^Something went wrong\. Try again\. \(Reference [0-9a-f]{8}\)$/) });
  });
});
