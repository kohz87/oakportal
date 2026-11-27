import { describe, expect, it } from "vitest";
import { stageChartLine } from "./stage-chart-line";

describe("stageChartLine", () => {
  it("shows the average and the limit", () => {
    expect(stageChartLine({ averageDays: 5.2, limitDays: 7, openTasks: 3 })).toBe("5.2 days avg · limit 7 days");
  });

  it("shows the open count when there is no limit, and says so when nothing completed", () => {
    expect(stageChartLine({ averageDays: 1.5, limitDays: null, openTasks: 2 })).toBe("1.5 days avg · 2 open");
    expect(stageChartLine({ averageDays: null, limitDays: 2, openTasks: 0 })).toBe("No completions · limit 2 days");
  });
});
