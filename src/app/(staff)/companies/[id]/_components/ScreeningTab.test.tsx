import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("./SetRiskForm", () => ({ SetRiskForm: () => null }));

import type { CompanyView } from "./company-view";
import { ScreeningTab } from "./ScreeningTab";

const view = {
  company: { name: "Kopi Lane Holdings Pte. Ltd.", screeningStatus: null, screenedAt: null, riskRating: "HIGH" },
  officers: [],
} as unknown as CompanyView;

const render = (screeningStatus: string | null) =>
  renderToStaticMarkup(
    <ScreeningTab
      companyId="c1"
      view={{ company: { ...view.company, screeningStatus }, officers: [{ id: "o1", name: "Mei Ling Tan", role: "DIRECTOR", isCurrent: true }] } as unknown as CompanyView}
    />,
  );

describe("ScreeningTab", () => {
  it("says Sentroweb comes after launch, with no link to Connectors", () => {
    const html = render(null);
    expect(html).toContain("Screening runs through Sentroweb, which comes after launch");
    expect(html).not.toContain("/setup/connectors");
    expect(html).not.toContain("Needs the");
  });
  it("shows the risk rating in plain words as the first row", () => {
    const html = render(null);
    expect(html).toContain("Risk rating");
    expect(html).toContain("High risk");
  });
  it("never shows a person as clear, and carries any other company status to them", () => {
    const clear = render("Clear");
    expect(clear.split(">Clear<")).toHaveLength(2);
    expect(clear).toContain(">Not run<");
    expect(render("Possible match").split(">Possible match<")).toHaveLength(3);
  });
  it("shows names as plain titles, not clipped secondary text", () => {
    const html = render(null);
    expect(html).toContain("<b>Mei Ling Tan</b>");
    expect(html).not.toContain('class="clip"');
  });
});
