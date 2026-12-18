import { describe, expect, it } from "vitest";
import { newTaskErrors } from "./new-task-errors";

describe("newTaskErrors", () => {
  it("needs a company, or an explicit no-company choice, and no title", () => {
    expect(newTaskErrors({ companyId: "", noCompany: false })).toEqual({
      companyId: ["Choose a company, or switch on Internal task (no company)."],
    });
    expect(newTaskErrors({ companyId: "c1", noCompany: false })).toEqual({});
    expect(newTaskErrors({ companyId: "", noCompany: true })).toEqual({});
  });
});
