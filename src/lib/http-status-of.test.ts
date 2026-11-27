import { describe, expect, it } from "vitest";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "./errors";
import { httpStatusOf } from "./http-status-of";

describe("httpStatusOf", () => {
  it("returns the status of each AppError subclass", () => {
    expect(httpStatusOf(new NotFoundError())).toBe(404);
    expect(httpStatusOf(new PermissionError())).toBe(403);
    expect(httpStatusOf(new ValidationError())).toBe(422);
    expect(httpStatusOf(new ConflictError())).toBe(409);
  });

  it("returns 500 for a plain Error", () => {
    expect(httpStatusOf(new Error("boom"))).toBe(500);
  });

  it("returns 500 for non-error values", () => {
    expect(httpStatusOf(undefined)).toBe(500);
    expect(httpStatusOf(null)).toBe(500);
    expect(httpStatusOf("NotFound")).toBe(500);
    expect(httpStatusOf({ httpStatus: 404 })).toBe(500);
  });
});
