import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn(async () => allowed) }));
vi.mock("./SetRiskForm", () => ({ SetRiskForm: () => null }));

import type { CompanyView } from "./company-view";
import { ScreeningTab } from "./ScreeningTab";

let allowed = true;
const ctx = {} as never;
const view = {
  company: { name: "Kopi Lane Holdings Pte. Ltd.", screeningStatus: null, screenedAt: null, riskRating: "HIGH" },
  officers: [],
} as unknown as CompanyView;

describe("ScreeningTab", () => {
  it("says on the page why Run check is off, with a link to Setup", async () => {
    const html = renderToStaticMarkup(await ScreeningTab({ companyId: "c1", view, ctx }));
    expect(html).toContain("Run check is switched off because the Sentroweb connector");
    expect(html).toContain('href="/setup/connectors"');
  });
  it("shows the risk rating in plain words as the first row", async () => {
    const html = renderToStaticMarkup(await ScreeningTab({ companyId: "c1", view, ctx }));
    expect(html).toContain("Risk rating");
    expect(html).toContain("High risk");
  });
  it("sends people without connector access to an administrator instead of a link", async () => {
    allowed = false;
    const html = renderToStaticMarkup(await ScreeningTab({ companyId: "c1", view, ctx }));
    allowed = true;
    expect(html).not.toContain("/setup/connectors");
    expect(html).toContain("Ask an administrator");
  });
});
