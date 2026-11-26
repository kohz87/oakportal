import { describe, expect, it } from "vitest";
import {
  AppError,
  ConflictError,
  NotFoundError,
  PermissionError,
  ValidationError,
  httpStatusOf,
} from "./errors";

describe("error classes", () => {
  it("NotFoundError is an AppError with 404", () => {
    const err = new NotFoundError("Company not found");
    expect(err).toBeInstanceOf(AppError);
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("NotFoundError");
    expect(err.code).toBe("NOT_FOUND");
    expect(err.httpStatus).toBe(404);
    expect(err.message).toBe("Company not found");
  });

  it("PermissionError has 403 and a default message", () => {
    const err = new PermissionError();
    expect(err).toBeInstanceOf(AppError);
    expect(err.name).toBe("PermissionError");
    expect(err.httpStatus).toBe(403);
    expect(err.message.length).toBeGreaterThan(0);
  });

  it("ValidationError has 422 and carries field errors", () => {
    const err = new ValidationError("Invalid input", { email: ["Enter a valid email"] });
    expect(err).toBeInstanceOf(AppError);
    expect(err.name).toBe("ValidationError");
    expect(err.httpStatus).toBe(422);
    expect(err.fieldErrors).toEqual({ email: ["Enter a valid email"] });
  });

  it("ValidationError field errors default to an empty record", () => {
    const err = new ValidationError();
    expect(err.fieldErrors).toEqual({});
  });

  it("ConflictError has 409", () => {
    const err = new ConflictError("Already signed");
    expect(err).toBeInstanceOf(AppError);
    expect(err.name).toBe("ConflictError");
    expect(err.code).toBe("CONFLICT");
    expect(err.httpStatus).toBe(409);
  });
});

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
