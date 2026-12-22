import { describe, expect, it } from "vitest";
import { automationsRunDetail } from "./automations-run-detail";

describe("automationsRunDetail", () => {
  it("uses the singular for one of each", () => {
    expect(automationsRunDetail({ matched: 1, ran: 1, failed: 0, needsAttention: 1 }, 1)).toBe("Matched 1 event, ran 1 step, 0 not finished, 1 needs attention, across 1 workspace");
  });

  it("uses the plural otherwise", () => {
    expect(automationsRunDetail({ matched: 2, ran: 0, failed: 2, needsAttention: 2 }, 3)).toBe("Matched 2 events, ran 0 steps, 2 not finished, 2 need attention, across 3 workspaces");
  });
});
