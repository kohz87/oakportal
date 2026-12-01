import { describe, expect, it } from "vitest";
import { isCompanyScopeHref } from "./is-company-scope-href";

describe("isCompanyScopeHref", () => {
  it("is true for the route that clears the company", () => {
    expect(isCompanyScopeHref("/company-scope/clear?next=%2Ftasks")).toBe(true);
  });
  it("is false for an ordinary list link", () => {
    expect(isCompanyScopeHref("/tasks?view=board")).toBe(false);
  });
});
