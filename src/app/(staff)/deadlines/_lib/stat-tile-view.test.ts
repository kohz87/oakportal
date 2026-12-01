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

  it("keeps every view for the Pending filing tile, which filters by its own flag", () => {
    for (const view of DEADLINE_VIEWS) expect(statTileView(view, "pending")).toBe(view);
  });

  it("switches only the workload to the table for Filed, which needs a status filter", () => {
    expect(statTileView("workload", "filed")).toBe("table");
    expect(statTileView("matrix", "filed")).toBe("matrix");
    expect(statTileView("calendar", "filed")).toBe("calendar");
  });
});
