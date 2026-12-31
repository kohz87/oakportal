import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("./SetRiskForm", () => ({ SetRiskForm: () => null }));
const statuses = vi.hoisted(() => vi.fn());
vi.mock("@/server/contacts/screening/list-screening-statuses", () => ({ listScreeningStatuses: statuses }));

import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import type { CompanyView } from "./company-view";
import { ScreeningTab } from "./ScreeningTab";

const view = {
  company: { name: "Kopi Lane Holdings Pte. Ltd.", screeningStatus: null, screenedAt: null, riskRating: "HIGH" },
  officers: [],
} as unknown as CompanyView;

const person = { id: "o1", personKey: "p1", name: "Mei Ling Tan", role: "DIRECTOR", isCurrent: true, contactId: "k1" };
const render = async (screeningStatus: string | null, own: [string, object][] = [["k1", { status: "Not run", checkedOn: null }]], officer: object = person) => {
  statuses.mockResolvedValue(new Map(own));
  return renderToStaticMarkup(await ScreeningTab({ companyId: "c1", ctx: {} as Ctx, view: { company: { ...view.company, screeningStatus }, officers: [officer], shareholders: [] } as unknown as CompanyView }));
};

describe("ScreeningTab", () => {
  it("says where results are added and that the automatic check is not connected, with no link to Connectors", async () => {
    const html = await render(null);
    expect(html).toContain("an Admin adds them there. Running the check from here through Sentroweb is not connected yet.");
    expect(html).not.toContain("/setup/connectors");
    expect(html).not.toContain("Needs the");
  });
  it("shows the risk rating in plain words as the first row", async () => {
    const html = await render(null);
    expect(html).toContain("Risk rating");
    expect(html).toContain("High risk");
  });
  // Regression: a person took over the status of their company, whatever was found about themselves.
  it("a person has their own result, which leads to their contact, and never the company's", async () => {
    const clear = await render("Clear");
    expect(clear.split(">Clear<")).toHaveLength(2);
    expect(clear).toContain(">Not run<");
    const match = await render("Possible match", [["k1", { status: "Clear", checkedOn: "2026-12-31" }]]);
    expect(match.split(">Possible match<")).toHaveLength(2);
    expect(match).toMatch(/href="\/contacts\/k1".*Mei Ling Tan.*last screened 31 Dec 2026.*>Clear</);
  });
  it("somebody without a contact is not run, and says why", async () => {
    const html = await render("Clear", [], { ...person, contactId: null });
    expect(html).toContain("no contact linked, so no results");
    expect(html).toContain(">Not run<");
    expect(html).not.toContain("/contacts/");
  });
  it("whoever can’t see contacts reads no result, not even that there is none", async () => {
    statuses.mockRejectedValueOnce(new PermissionError("no"));
    const html = renderToStaticMarkup(await ScreeningTab({ companyId: "c1", ctx: {} as Ctx, view: { company: view.company, officers: [person], shareholders: [] } as unknown as CompanyView }));
    expect(html).toContain("you can’t see contacts");
    expect(html.split(">Not run<")).toHaveLength(2);
  });
  it("shows names as plain titles, not clipped secondary text", async () => {
    const html = await render(null);
    expect(html).toContain("<b>Mei Ling Tan</b>");
    expect(html).not.toContain('class="clip"');
  });
});
