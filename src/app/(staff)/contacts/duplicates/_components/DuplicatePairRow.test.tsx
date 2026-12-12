import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { DuplicatePairRowProps } from "./DuplicatePairRow";
import { DuplicatePairRow } from "./DuplicatePairRow";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {}, push() {}, replace() {} }) }));
vi.mock("@/components/ui/useToast", () => ({ useToast: () => ({ toast: () => {} }) }));
vi.mock("../../actions/record-duplicate-decision-action", () => ({ recordDuplicateDecisionAction: vi.fn() }));
vi.mock("../../_components/MergeCompareDialog", () => ({ MergeCompareDialog: () => null }));

const pair: DuplicatePairRowProps["pair"] = {
  leftContactId: "c-left",
  leftName: "Made Up Holdings Pte. Ltd.",
  leftContactType: "CORPORATE",
  rightContactId: "c-right",
  rightName: "Made Up Holding",
  rightContactType: "CORPORATE",
  reasons: ["SIMILAR_NAME"],
  leftIdNumberMasked: null,
  rightIdNumberMasked: null,
  leftStaysBecause: "MORE_LINKS",
  leftLinkCount: 1,
  rightLinkCount: 0,
};

describe("DuplicatePairRow", () => {
  const html = renderToStaticMarkup(<DuplicatePairRow pair={pair} canMerge />);
  const without = renderToStaticMarkup(<DuplicatePairRow pair={pair} canMerge={false} />);

  it("is its own wrapping row", () => {
    expect(html).toContain('<div class="li dup-row">');
  });

  it("offers Not a duplicate as an outlined button beside the reason box", () => {
    expect(html).toMatch(/<form[^>]*class="dup-form"/);
    const button = html.match(/<button[^>]*>Not a duplicate<\/button>/)?.[0] ?? "";
    expect(button).toContain('class="btn sm"');
    expect(html).not.toContain("Not the same person");
  });

  it("shows Merge only to someone who may merge, and Not a duplicate to everyone", () => {
    expect(html).toContain(">Merge<");
    expect(without).not.toContain(">Merge<");
    expect(without).toContain(">Not a duplicate</button>");
  });

  it("labels the reason box with a short hint that fits", () => {
    expect(html).toContain('placeholder="Reason"');
    expect(html).not.toContain("Why they are different");
  });
});
