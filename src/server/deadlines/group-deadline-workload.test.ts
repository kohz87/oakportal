import { describe, expect, it } from "vitest";
import { groupDeadlineWorkload } from "./group-deadline-workload";
import type { DeadlineGroupRow } from "./group-deadline-matrix";

function row(ownerId: string, ownerName: string, dueDay: string, n: number): DeadlineGroupRow[] {
  return Array.from({ length: n }, (_, i) => ({ id: ownerId + i, ownerId, ownerName, dueDay, status: "OPEN" }) as unknown as DeadlineGroupRow);
}

describe("groupDeadlineWorkload", () => {
  it("lists the busiest owner first: overdue, then open, both descending", () => {
    const rows = [
      ...row("u1", "Arjun Nair", "2026-12-20", 7),
      ...row("u2", "Daniel Koh", "2026-12-21", 8),
      ...row("u3", "Mei Ling Tan", "2026-11-01", 5),
      ...row("u3", "Mei Ling Tan", "2026-12-22", 10),
    ];
    const owners = groupDeadlineWorkload(rows, "2026-11-28");
    expect(owners.map((o) => o.ownerName)).toEqual(["Mei Ling Tan", "Daniel Koh", "Arjun Nair"]);
  });

  it("breaks a tie on name", () => {
    const rows = [...row("u2", "Daniel Koh", "2026-12-21", 2), ...row("u1", "Arjun Nair", "2026-12-20", 2)];
    expect(groupDeadlineWorkload(rows, "2026-11-28").map((o) => o.ownerName)).toEqual(["Arjun Nair", "Daniel Koh"]);
  });

  it("calls the lane with no owner at all No owner, as the filter it links to does", () => {
    const rows = [{ id: "d1", ownerId: null, ownerName: null, dueDay: "2026-12-20", status: "OPEN" } as unknown as DeadlineGroupRow];
    expect(groupDeadlineWorkload(rows, "2026-11-28").map((o) => o.ownerName)).toEqual(["No owner"]);
  });
});
