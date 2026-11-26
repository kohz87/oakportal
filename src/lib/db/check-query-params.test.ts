import { describe, expect, it } from "vitest";
import { checkQueryParams } from "./check-query-params";

const run = (q: string) => checkQueryParams(new URLSearchParams(q), "DATABASE_URL");

describe("checkQueryParams sslmode", () => {
  it("keeps full verification for require, prefer and the verify modes", () => {
    for (const mode of ["require", "prefer", "verify-full", "verify-ca"]) expect(run("sslmode=" + mode).ssl).toBe(true);
  });
  it("skips verification only for an explicit no-verify", () => {
    expect(run("sslmode=no-verify").ssl).toEqual({ rejectUnauthorized: false });
  });
  it("turns ssl off for disable and refuses unknown modes", () => {
    expect(run("sslmode=disable").ssl).toBe(false);
    expect(() => run("sslmode=allow")).toThrow(/not supported/);
  });
  it("still refuses other parameters", () => {
    expect(() => run("host=evil")).toThrow(/not allowed/);
  });
});
