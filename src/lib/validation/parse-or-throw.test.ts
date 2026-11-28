import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ValidationError } from "@/lib/errors";
import { parseOrThrow } from "./parse-or-throw";
import { summariseFieldErrors } from "./summarise-field-errors";

const schema = z.object({ name: z.string().trim().min(1), email: z.string().email(), shareClass: z.string().max(40) });
const good = { name: "Mei Ling Tan", email: "mei@kopilane.example", shareClass: "Ordinary" };

function failure(input: unknown): ValidationError {
  try {
    parseOrThrow(schema, input);
  } catch (err) {
    if (err instanceof ValidationError) return err;
  }
  throw new Error("expected a ValidationError");
}

describe("parseOrThrow summary", () => {
  it("uses the one wrong field's own message as the error", () => {
    const err = failure({ ...good, shareClass: "x".repeat(41) });
    expect(err.message).toBe("Too long: keep it under 41 characters.");
    expect(err.fieldErrors.shareClass).toEqual([err.message]);
  });
  it("says how many fields need attention when two or more are wrong, and keeps every message", () => {
    const err = failure({ name: "", email: "nope", shareClass: "Ordinary" });
    expect(err.message).toBe("2 fields need attention");
    expect(Object.keys(err.fieldErrors).sort()).toEqual(["email", "name"]);
  });
  it("returns the parsed data when nothing is wrong", () => {
    expect(parseOrThrow(schema, good)).toEqual(good);
  });
});

describe("summariseFieldErrors", () => {
  it("counts fields, not messages", () => {
    expect(summariseFieldErrors({ a: ["x", "y"] })).toBe("x");
    expect(summariseFieldErrors({ a: ["x"], b: ["y"], c: [] })).toBe("2 fields need attention");
    expect(summariseFieldErrors({})).toBe("Some fields are invalid");
  });
});

describe("ValidationError", () => {
  it("replaces the generic line when field messages exist", () => {
    expect(new ValidationError("Some fields are invalid", { clientSecret: ["Enter the client secret."] }).message).toBe("Enter the client secret.");
    expect(new ValidationError("Some fields are invalid", { apiKey: ["Enter the API key."], clientSecret: ["Enter the client secret."] }).message).toBe("2 fields need attention");
    expect(new ValidationError("Pick at most 200 companies at a time.", { ids: ["Choose at most 200."] }).message).toBe("Pick at most 200 companies at a time.");
    expect(new ValidationError().message).toBe("Some fields are invalid");
  });
});
