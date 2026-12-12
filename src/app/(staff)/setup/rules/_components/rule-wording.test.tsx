import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PublishRuleButton } from "./PublishRuleButton";
import { RuleDetail } from "./RuleDetail";
import { RuleList } from "./RuleList";
import { RuleSummaryCard } from "./RuleSummaryCard";

vi.mock("../actions/publish-rule-action", () => ({ publishRuleAction: vi.fn() }));
// The dialog renders its children in static markup, so the title and the confirm text can be checked.
vi.mock("@/components/ui", async (orig) => {
  const { createElement } = await import("react");
  return {
    ...(await orig<typeof import("@/components/ui")>()),
    Dialog: ({ children }: { children?: unknown }) => createElement("div", null, children as never),
  };
});

// A rule code such as SG_AGM_DUE, which must never reach the screen.
const CODE = /\b[A-Z]+(_[A-Z]+)+\b/;

describe("rule wording", () => {
  const row = {
    id: "r1",
    code: "SG_AGM_DUE",
    name: "Annual general meeting (AGM)",
    authority: "ACRA",
    plainRule: "Within 6 months",
    currentVersion: 1,
    hasDraft: true,
  };

  it("the summary card shows how often, not the rule code", () => {
    const html = renderToStaticMarkup(
      <RuleSummaryCard
        authority="ACRA"
        recurrenceLabel="Every year"
        appliesTo="All companies"
        plainRule="Within 6 months of the year end"
        currentVersion={1}
      />,
    );
    expect(html).not.toMatch(CODE);
    expect(html).toContain("How often");
    expect(html).not.toContain("Recurrence");
    expect(html).not.toContain(">Code<");
  });

  it("the publish dialog names the rule, not its code", () => {
    const html = renderToStaticMarkup(
      <PublishRuleButton ruleId="r1" ruleName="Annual general meeting (AGM)" draftRevision={1} nextVersion={2} />,
    );
    expect(html).toContain("Publish Annual general meeting (AGM)?");
    expect(html).not.toMatch(CODE);
  });

  it("the list shows a draft as a pill beside the published version", () => {
    const withDraft = renderToStaticMarkup(<RuleList rows={[row] as never} selectedId="r1" />);
    expect(withDraft).toContain("Published v1");
    expect(withDraft).toContain(">Draft<");
    const withoutDraft = renderToStaticMarkup(<RuleList rows={[{ ...row, hasDraft: false }] as never} selectedId="r1" />);
    expect(withoutDraft).not.toContain(">Draft<");
  });

  it("the rule page says how often and names the rule on its publish button, with no code", () => {
    const view = {
      rule: { id: "r1", code: "SG_AGM_DUE", name: "Annual general meeting (AGM)" },
      draft: { draftRevision: 1, recurrence: null, applicability: null, milestones: [] },
      current: null,
      versions: [],
    };
    const html = renderToStaticMarkup(<RuleDetail row={row as never} view={view as never} impact={null} />);
    expect(html).toContain("How often");
    expect(html).toContain("Publish Annual general meeting (AGM)?");
    expect(html).not.toContain("Recurrence");
    // href values carry the rule id in the URL, so they are left out of the check.
    expect(html.replace(/href="[^"]*"/g, "")).not.toMatch(CODE);
  });
});
