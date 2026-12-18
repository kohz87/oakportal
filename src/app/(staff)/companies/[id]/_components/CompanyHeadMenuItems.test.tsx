import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CompanyHeadMenuItems } from "./CompanyHeadMenuItems";

vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));

describe("CompanyHeadMenuItems", () => {
  it("offers the Sentroweb check as coming after launch, not as needing a connector", () => {
    const html = renderToStaticMarkup(<CompanyHeadMenuItems companyId="c1" />);
    expect(html).toContain("Sentroweb check");
    expect(html).toContain("Comes after launch");
    expect(html).not.toContain("Needs the");
  });
});
