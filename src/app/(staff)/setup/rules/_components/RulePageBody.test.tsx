import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { RuleDetail } from "./RuleDetail";
import { RulePageBody } from "./RulePageBody";

vi.mock("./DraftEditor", () => ({ DraftEditor: () => null }));
vi.mock("./PreviewDatesCard", () => ({ PreviewDatesCard: () => null }));
vi.mock("./PublishRuleButton", () => ({ PublishRuleButton: () => null }));
vi.mock("./StartDraftButton", () => ({ StartDraftButton: () => null }));
vi.mock("./CurrentMilestonesCard", () => ({ CurrentMilestonesCard: () => null }));
vi.mock("./PreviewImpactButton", () => ({ PreviewImpactButton: () => null }));

const CODE = /\b[A-Z]+(_[A-Z]+)+\b/;
const milestone = { milestoneKey: "due", name: "Due", dateExpression: { kind: "DAY_OF_MONTH", day: 15 }, businessDayAdjustment: "NONE", isActive: true };
const view = {
  rule: { id: "r1", code: "MY_NEW_RULE", name: "My new rule", description: null },
  current: { id: "v1", version: 1, recurrence: { kind: "ANNUALLY" }, applicability: null, milestones: [milestone] },
  draft: { id: "v2", draftRevision: 1, recurrence: { kind: "MONTHLY" }, applicability: null, milestones: [milestone], parameters: [] },
  versions: [],
};

describe("rule facts show the published version", () => {
  it("the rule page says Annually, not the draft's Monthly, and no raw code for a rule made from scratch", () => {
    const html = renderToStaticMarkup(<RulePageBody view={view as never} presets={[]} />);
    expect(html).toContain("Annually");
    expect(html).not.toContain("Monthly");
    expect(html).toContain("Day 15 of the month");
    expect(html.replace(/href="[^"]*"/g, "")).not.toMatch(CODE);
  });

  it("the list's detail panel says Annually, not the draft's Monthly", () => {
    const row = { id: "r1", code: "MY_NEW_RULE", name: "My new rule", authority: "Not set", plainRule: "Day 15 of the month", currentVersion: 1, hasDraft: true };
    const html = renderToStaticMarkup(<RuleDetail row={row} view={view as never} impact={null} />);
    expect(html).toContain("Annually");
    expect(html).not.toContain("Monthly");
  });
});
