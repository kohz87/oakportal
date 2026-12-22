import { describe, expect, it, vi } from "vitest";
import { Pager } from "@/components/ui/Pager";
import { findElement } from "../../../../../tests/helpers/find-element";
import { DeadlineTable } from "./DeadlineTable";
import { DeadlineTableView } from "./DeadlineTableView";

vi.mock("./DeadlineTable", () => ({ DeadlineTable: () => null }));

// Regression: the deadlines table had its own pager with no way to jump to a page. It now uses the shared one.
describe("DeadlineTableView, pages", () => {
  it("pages with the shared pager, keeping the filters and the scroll position", () => {
    const data = { rows: [], total: 120, matched: 120, capped: false, page: 2, limit: 50, totalPages: 3 };
    const search = { view: "table", status: "OPEN", companyId: "co1", page: 2 } as never;
    const tree = DeadlineTableView({ data: data as never, search, empty: { title: "" } as never, clearHref: "/deadlines" });
    // Inside the table's card, as on the other lists.
    const card = findElement<{ children?: unknown }>(tree, DeadlineTable);
    expect(findElement<object>(card?.props.children as never, Pager)).toBeTruthy();
    expect(findElement<object>(tree, Pager)?.props).toMatchObject({
      page: 2,
      pageSize: 50,
      total: 120,
      baseHref: "/deadlines?view=table&status=OPEN&companyId=co1",
      scroll: false,
    });
  });
});
