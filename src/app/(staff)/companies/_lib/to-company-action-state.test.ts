import { describe, expect, it } from "vitest";
import { ConflictError, ValidationError } from "@/lib/errors";
import { toCompanyActionState } from "./to-company-action-state";

describe("toCompanyActionState", () => {
  it("keeps field errors from validation", () => {
    const state = toCompanyActionState(new ValidationError("Some fields are invalid", { uen: ["Enter a valid UEN."] }));
    expect(state).toEqual({ ok: false, error: "Enter a valid UEN.", fieldErrors: { uen: ["Enter a valid UEN."] } });
  });
  it("shows the message of other known errors", () => {
    expect(toCompanyActionState(new ConflictError("A company with this UEN already exists in this workspace.")).error).toBe(
      "A company with this UEN already exists in this workspace.",
    );
  });
  it("hides unknown errors behind a generic message", () => {
    const state = toCompanyActionState(new Error("connect ECONNREFUSED 10.0.0.5:5432"));
    expect(state).toEqual({ ok: false, error: expect.stringMatching(/^Could not save the company\. Try again\. \(Reference [0-9a-f]{8}\)$/) });
  });
});
