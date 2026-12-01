import { describe, expect, it } from "vitest";
import { newTaskErrors } from "./new-task-errors";

describe("newTaskErrors", () => {
  it("needs a title and a company", () => {
    expect(newTaskErrors({ title: "", companyId: "", noCompany: false })).toEqual({
      title: ["Enter a title for the task."],
      companyId: ["Choose a company, or tick that this task isn't for a company."],
    });
  });
  it("treats a title of spaces as missing", () => {
    expect(Object.keys(newTaskErrors({ title: "   ", companyId: "c1", noCompany: false }))).toEqual(["title"]);
  });
  it("accepts a company, or an explicit no-company choice", () => {
    expect(newTaskErrors({ title: "File the annual return", companyId: "c1", noCompany: false })).toEqual({});
    expect(newTaskErrors({ title: "Tidy the shared drive", companyId: "", noCompany: true })).toEqual({});
  });
});
