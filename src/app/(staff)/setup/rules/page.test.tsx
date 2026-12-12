import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEADLINE_RULE_PRESETS } from "@/lib/deadlines/presets/deadline-rule-presets";
import { listRulePresets } from "@/server/rules/list-rule-presets";
import { listRules } from "@/server/rules/list-rules";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ({})) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn(async () => false) }));
vi.mock("@/server/rules/list-rules", () => ({ listRules: vi.fn(async () => []) }));
vi.mock("@/server/rules/list-rule-presets", () => ({ listRulePresets: vi.fn(async () => []) }));
vi.mock("@/server/rules/get-rule", () => ({ getRule: vi.fn(async () => ({})) }));
vi.mock("@/server/rules/list-rule-impact", () => ({ listRuleImpact: vi.fn(async () => []) }));
vi.mock("./_components/RuleDetail", () => ({ RuleDetail: () => null }));
vi.mock("./_components/NewRuleButton", () => ({ NewRuleButton: () => null }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/setup/rules",
  useSearchParams: () => new URLSearchParams(),
}));

const agm = DEADLINE_RULE_PRESETS.SG_AGM_DUE.definition.milestones[0];

beforeEach(() => {
  vi.mocked(listRulePresets).mockResolvedValue([]);
});

describe("deadline rules page", () => {
  it("describes a from-scratch rule in plain words, never its code", async () => {
    vi.mocked(listRules).mockResolvedValueOnce([
      {
        id: "r1",
        code: "ZZ_CUSTOM",
        name: "ZZ custom rule",
        description: null,
        isActive: true,
        archivedAt: null,
        currentVersion: 1,
        hasDraft: false,
        milestones: [{ ruleVersionId: "v1", milestoneKey: "day-15", name: "Day 15", dateExpression: { kind: "DAY_OF_MONTH", day: 15 }, businessDayAdjustment: "NONE", isActive: true }],
      },
    ] as never);
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Day 15 of the month");
    expect(html.replace(/href="[^"]*"/g, "")).not.toContain("ZZ_CUSTOM");
  });

  it("does not show the preset's old sentence for an edited AGM rule", async () => {
    vi.mocked(listRulePresets).mockResolvedValueOnce(Object.values(DEADLINE_RULE_PRESETS));
    vi.mocked(listRules).mockResolvedValueOnce([
      {
        id: "r2",
        code: "SG_AGM_DUE",
        name: "Annual general meeting (AGM)",
        description: null,
        isActive: true,
        archivedAt: null,
        currentVersion: 1,
        hasDraft: false,
        milestones: [{ ruleVersionId: "v2", milestoneKey: agm.key, name: agm.name, dateExpression: { ...(agm.expression as object), amount: 7 }, businessDayAdjustment: agm.businessDayAdjustment, isActive: agm.isActive }],
      },
    ] as never);
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).not.toContain("six months");
    expect(html).toContain("7 months");
  });
});
