import { describe, expect, it } from "vitest";
import { deadlineHref } from "./deadline-href";
import type { DeadlineSearch } from "./parse-deadline-search";

const base: DeadlineSearch = { view: "table", page: 1 };

describe("deadlineHref", () => {
  it("keeps the view and leaves out empty values and page 1", () => {
    expect(deadlineHref(base)).toBe("/deadlines?view=table");
  });

  it("applies changes and keeps the other filters", () => {
    const current: DeadlineSearch = { ...base, companyId: "co1", status: "OPEN" };
    expect(deadlineHref(current, { page: 2 })).toBe("/deadlines?view=table&status=OPEN&companyId=co1&page=2");
  });

  it("removes the deadline param when it is set to undefined", () => {
    const current: DeadlineSearch = { ...base, deadline: "d1" };
    expect(deadlineHref(current, { deadline: undefined })).toBe("/deadlines?view=table");
    expect(deadlineHref(current)).toBe("/deadlines?view=table&deadline=d1");
  });

  it("keeps the table sort and the calendar month, and leaves out an ascending direction", () => {
    expect(deadlineHref(base, { sort: { key: "due", dir: "asc" } })).toBe("/deadlines?view=table&sort=due");
    expect(deadlineHref(base, { sort: { key: "company", dir: "desc" }, month: "2027-01", page: 2 })).toBe("/deadlines?view=table&month=2027-01&sort=company&dir=desc&page=2");
    expect(deadlineHref({ ...base, sort: { key: "due", dir: "asc" } }, { sort: undefined })).toBe("/deadlines?view=table");
  });

  it("writes the overdue filter as overdue=1", () => {
    expect(deadlineHref(base, { overdue: true, status: "OPEN" })).toBe("/deadlines?view=table&status=OPEN&overdue=1");
  });
});
