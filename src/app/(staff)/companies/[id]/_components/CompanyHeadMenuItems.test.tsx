import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { CompanyHeadMenuItems } from "./CompanyHeadMenuItems";

vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));

it("leads to the Screening tab, where the Sentroweb check is run", () => {
  const html = renderToStaticMarkup(<CompanyHeadMenuItems companyId="c1" />);
  expect(html).toMatch(/href="\/companies\/c1\?tab=screening"[^>]*>Sentroweb check</);
  expect(html).not.toContain("Comes after launch");
});
