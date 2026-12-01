import { describe, expect, it } from "vitest";
import { auditOrderBy } from "./audit-order-by";

describe("auditOrderBy", () => {
  it("is newest first without a sort", () => {
    expect(auditOrderBy(undefined)).toEqual([{ at: "desc" }, { id: "desc" }]);
  });
  it("sorts by the chosen column, newest first for ties", () => {
    expect(auditOrderBy({ key: "actor", dir: "asc" })).toEqual([{ actorName: "asc" }, { at: "desc" }, { id: "desc" }]);
    expect(auditOrderBy({ key: "what", dir: "desc" })).toEqual([{ summary: "desc" }, { at: "desc" }, { id: "desc" }]);
  });
  it("sorts time in the chosen direction", () => {
    expect(auditOrderBy({ key: "when", dir: "asc" })).toEqual([{ at: "asc" }, { id: "asc" }]);
  });
});
