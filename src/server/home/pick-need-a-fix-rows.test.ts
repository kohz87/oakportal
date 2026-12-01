import { describe, expect, it } from "vitest";
import type { HomeItem } from "./home-item";
import { pickNeedAFixRows } from "./pick-need-a-fix-rows";

const item = (id: string, source: HomeItem["source"]): HomeItem => ({
  id, source, title: id, context: "", href: "/", tone: "red", companyId: null, companyName: null, dayKey: null, pill: null, scoreDrafted: false,
});

describe("pickNeedAFixRows", () => {
  it("keeps the first rows in order when the duplicated-charges row is already among them", () => {
    const rows = [item("a", "overdue-deadline"), item("dup", "duplicate-charge"), item("b", "overdue-task"), item("c", "failed-batch")];
    expect(pickNeedAFixRows(rows, 3).map((row) => row.id)).toEqual(["a", "dup", "b"]);
  });

  it("gives the duplicated-charges row the last place when it would have been cut", () => {
    const rows = [item("a", "overdue-deadline"), item("b", "overdue-deadline"), item("c", "overdue-task"), item("d", "coverage"), item("dup", "duplicate-charge")];
    expect(pickNeedAFixRows(rows, 3).map((row) => row.id)).toEqual(["a", "b", "dup"]);
  });

  it("changes nothing when there is no duplicated-charges row", () => {
    const rows = [item("a", "overdue-deadline"), item("b", "overdue-task"), item("c", "coverage"), item("d", "coverage")];
    expect(pickNeedAFixRows(rows, 3).map((row) => row.id)).toEqual(["a", "b", "c"]);
  });
});
