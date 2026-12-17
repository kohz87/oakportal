import { describe, expect, it } from "vitest";
import { AppError, ValidationError } from "@/lib/errors";
import { scrubIdNumbers } from "./scrub-id-numbers";

describe("scrubIdNumbers", () => {
  it("scrubs the message and the stack", () => {
    const err = new Error("Could not place S1234567D on the page");
    err.stack = "Error: Could not place S1234567D on the page\n    at render";
    const scrubbed = scrubIdNumbers(err, ["S1234567D"]);
    expect(scrubbed.message).toBe("Could not place •••• on the page");
    expect(scrubbed.stack).not.toContain("S1234567D");
  });

  it("keeps an AppError an AppError with its code", () => {
    const err = new ValidationError("ZZ UX TEST 9999 failed");
    const scrubbed = scrubIdNumbers(err, ["9999"]);
    expect(scrubbed).toBeInstanceOf(ValidationError);
    expect(scrubbed).toBeInstanceOf(AppError);
    expect((scrubbed as AppError).code).toBe("VALIDATION_FAILED");
    expect(scrubbed.message).toBe("ZZ UX TEST •••• failed");
  });
});
