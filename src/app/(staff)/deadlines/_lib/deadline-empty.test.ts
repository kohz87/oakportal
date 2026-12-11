import { describe, expect, it } from "vitest";
import type { SelectOption } from "@/components/ui";
import { deadlineClearHref } from "./deadline-clear-href";
import { deadlineEmpty } from "./deadline-empty";

const companies: SelectOption[] = [{ value: "co1", label: "Harbourline Logistics" }];
const owners: SelectOption[] = [{ value: "u1", label: "Mei Ling Tan" }];

describe("deadlineEmpty", () => {
  it("says no deadlines exist yet when no filter is on", () => {
    const empty = deadlineEmpty({ view: "table", page: 1 }, companies, owners);
    expect(empty.title).toBe("No deadlines yet");
    expect(empty.filtered).toBe(false);
  });

  it("names the filters in effect and never mentions dates when none are set", () => {
    const empty = deadlineEmpty({ view: "table", page: 1, unconfirmed: true, status: "OPEN" }, companies, owners);
    expect(empty.title).toBe("No deadlines match To be confirmed and Status: Open");
    expect(empty.hint).not.toMatch(/date/i);
  });

  it("calls a completed status Filed, as the Status select does", () => {
    expect(deadlineEmpty({ view: "table", page: 1, status: "COMPLETED" }, companies, owners).title).toContain("Status: Filed");
  });

  it("names the From date in the table, and not in the matrix or workload, which ignore dates", () => {
    const table = deadlineEmpty({ view: "table", page: 1, from: "2026-11-01" }, companies, owners);
    expect(table.title).toContain("From ");
    for (const view of ["matrix", "workload"] as const) {
      const empty = deadlineEmpty({ view, page: 1, from: "2026-11-01" }, companies, owners);
      expect(empty.title).not.toContain("From ");
      expect(empty.filtered).toBe(false);
    }
  });

  it("shows the open-only workload with its own first-run words, and leaves out the status the matrix ignores", () => {
    const workload = deadlineEmpty({ view: "workload", page: 1, status: "COMPLETED" }, companies, owners);
    expect(workload.filtered).toBe(false);
    expect(workload.title).toBe("No open deadlines");
    const matrix = deadlineEmpty({ view: "matrix", page: 1, status: "WAIVED" }, companies, owners);
    expect(matrix.filtered).toBe(false);
  });

  it("names the client, the no-owner filter and the filing type together", () => {
    const empty = deadlineEmpty({ view: "matrix", page: 1, ownerId: "none", companyId: "co1", rules: ["SG_ECI"] }, companies, owners);
    expect(empty.title).toBe("No deadlines match Client: Harbourline Logistics, No owner and Filing type: ECI");
  });

  it("says an owner who is no longer a member is not a current member, without showing the id", () => {
    const empty = deadlineEmpty({ view: "table", page: 1, ownerId: "gone" }, companies, owners);
    expect(empty.title).toContain("Owner: not a current member");
    expect(empty.title).not.toContain("gone");
  });
});

describe("deadlineClearHref", () => {
  it("keeps the filing types when asked to, so the chip row's Clear leaves them on", () => {
    expect(deadlineClearHref({ view: "table", page: 1, rules: ["SG_ECI"] }, true)).toBe("/deadlines?view=table&rules=eci");
  });

  it("drops every filter, the filing types and the page by default", () => {
    expect(deadlineClearHref({ view: "table", page: 3, pending: true, check: true, unconfirmed: true, overdue: true, rules: ["SG_ECI"] })).toBe(
      "/deadlines?view=table",
    );
  });

  it("also clears the header company when a client is picked", () => {
    expect(deadlineClearHref({ view: "table", page: 1, companyId: "co1" })).toBe(
      "/company-scope/clear?next=" + encodeURIComponent("/deadlines?view=table"),
    );
  });
});
