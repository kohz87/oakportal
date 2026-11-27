import { describe, expect, it } from "vitest";
import { DEADLINE_VIEWS } from "./parse-deadline-search";
import { statTileView } from "./stat-tile-view";

describe("statTileView", () => {
  it("keeps every view for the overdue and to-be-confirmed tiles", () => {
    for (const view of DEADLINE_VIEWS) {
      expect(statTileView(view, "overdue")).toBe(view);
      expect(statTileView(view, "unconfirmed")).toBe(view);
    }
  });

  it("switches matrix and workload to the table for Pending filing, which needs a date range", () => {
    expect(statTileView("matrix", "pending")).toBe("table");
    expect(statTileView("workload", "pending")).toBe("table");
    expect(statTileView("calendar", "pending")).toBe("calendar");
    expect(statTileView("table", "pending")).toBe("table");
  });

  it("switches only the workload to the table for Filed, which needs a status filter", () => {
    expect(statTileView("workload", "filed")).toBe("table");
    expect(statTileView("matrix", "filed")).toBe("matrix");
    expect(statTileView("calendar", "filed")).toBe("calendar");
  });
});
