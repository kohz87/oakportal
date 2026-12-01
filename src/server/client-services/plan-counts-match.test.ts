import { describe, expect, it } from "vitest";
import { planCountsMatch } from "./plan-counts-match";
import type { ServiceDeadlineSetupPreview } from "./preview-service-deadline-setup";

const fresh: ServiceDeadlineSetupPreview = { rulesToAttach: 1, toAdd: 4, toLink: 2, toRedate: 0, toCancel: 3, kept: 1, heldBack: 0, notes: [], canRun: true };
const seen = { rulesToAttach: 1, toAdd: 4, toLink: 2, toRedate: 0, toCancel: 3 };

describe("plan counts match", () => {
  it("matches when every count is the same, ignoring notes and held back", () => {
    expect(planCountsMatch(seen, fresh)).toBe(true);
    expect(planCountsMatch(seen, { ...fresh, heldBack: 5, notes: ["x"] })).toBe(true);
  });

  it("does not match when any count differs", () => {
    for (const key of Object.keys(seen) as (keyof typeof seen)[]) expect(planCountsMatch({ ...seen, [key]: seen[key] + 1 }, fresh)).toBe(false);
  });
});
