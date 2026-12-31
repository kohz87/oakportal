import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./SetRiskForm", () => ({ SetRiskForm: () => null }));
vi.mock("@/app/(staff)/_shared/RefreshWhileRunning", () => ({ RefreshWhileRunning: ({ active }: { active: boolean }) => (active ? "[refreshes]" : null) }));
vi.mock("@/app/(staff)/_shared/screening/RunCheckButton", () => ({ RunCheckButton: ({ isReady }: { isReady: boolean }) => "[Run check" + (isReady ? "]" : " off]") }));
vi.mock("@/app/(staff)/_shared/screening/DecideScreeningButton", () => ({ DecideScreeningButton: () => "[Decide]" }));
const { overview, controls } = vi.hoisted(() => ({ overview: vi.fn(), controls: vi.fn() }));
vi.mock("@/server/screening/get-screening-overview", () => ({ getScreeningOverview: overview }));
vi.mock("@/server/screening/load-screening-controls", () => ({ loadScreeningControls: controls }));

import type { Ctx } from "@/lib/ctx/types";
import type { CompanyView } from "./company-view";
import { ScreeningTab } from "./ScreeningTab";

const NONE = { reportId: null, matchCount: 0, progress: null, failure: null };
const PERSON = { status: "Not run", checkedOn: null, ...NONE };
const person = { id: "o1", personKey: "p1", name: "ZZ Tan Mei", role: "DIRECTOR", isCurrent: true, contactId: "k1" };

const render = async ({ own = {}, company = {}, people = PERSON as object | null, run = null as object | null, officer = person as object } = {}) => {
  overview.mockResolvedValue({ run, company: { ...NONE, open: null, ...company }, contacts: people === null ? null : new Map(Object.keys(people).length ? [["k1", { ...PERSON, ...people }]] : []) });
  const view = { company: { name: "ZZ UX TEST Pte. Ltd.", screeningStatus: null, screenedAt: null, riskRating: "HIGH", ...own }, officers: [officer], shareholders: [] } as unknown as CompanyView;
  return renderToStaticMarkup(await ScreeningTab({ companyId: "c1", ctx: {} as Ctx, view }));
};

describe("ScreeningTab", () => {
  beforeEach(() => controls.mockResolvedValue({ candidates: [], address: "https://zz.example" }));

  it("an Admin runs the check from here, once Sentroweb is set up; nobody else sees the button", async () => {
    expect(await render()).toContain("[Run check]");
    controls.mockResolvedValue({ candidates: [], address: null });
    expect(await render()).toContain("[Run check off]");
    controls.mockResolvedValue(null);
    expect(await render()).not.toContain("Run check");
  });
  it("shows the risk rating in plain words as the first row", async () => {
    expect(await render()).toMatch(/Risk rating.*High risk.*ZZ UX TEST Pte/);
  });
  // Regression: a person took over the status of their company, whatever was found about themselves.
  it("a person has their own result, which leads to their contact, and never the company's", async () => {
    const clear = await render({ own: { screeningStatus: "Clear", screenedAt: "2026-12-30T04:00:00.000Z" } });
    expect(clear).toMatch(/Entity · last screened 30 Dec 2026.*>Clear<.*ZZ Tan Mei.*>Not run</);
    const match = await render({ own: { screeningStatus: "Possible match" }, people: { status: "Clear", checkedOn: "2026-12-31", reportId: "d1" } });
    expect(match).toMatch(/>Possible match<.*href="\/contacts\/k1".*ZZ Tan Mei.*last screened 31 Dec 2026.*href="\/documents\/vault\/d1".*>Clear</);
  });
  it("while a check runs it says how far it is, refreshes, and offers no second one", async () => {
    const html = await render({ run: { total: 4, done: 1 }, people: { progress: "Checking now" }, company: { progress: null } });
    expect(html).toContain("Checking 4 names in Sentroweb: 1 done.");
    expect(html).toContain("[refreshes]");
    expect(html).toContain("Checking now");
    expect(html).not.toContain("[Run check");
  });
  it("a search without a result is said to be no clear result, also when an earlier one was clear", async () => {
    const html = await render({ people: { status: "Clear", checkedOn: "2026-01-02", failure: { isSearched: true, reason: "Sentroweb took too long to answer." } } });
    expect(html).toMatch(/Sentroweb took too long to answer. This is not a clear result\..*>No result</);
    expect(html).not.toContain(">Clear<");
  });
  it("the company's own possible match shows what was found, and an Admin decides on it", async () => {
    const open = { checkId: "x1", matches: [{ category: "SIE", name: "ZZ Found Ltd", country: "Panama", dateOfBirth: null, yearOfBirth: null, source: null }] };
    const found = { own: { screeningStatus: "Possible match" }, company: { open, matchCount: 1 } };
    expect(await render(found)).toMatch(/ZZ Found Ltd.*Special interest entity · Panama.*Open Sentroweb.*\[Decide\]/);
    controls.mockResolvedValue(null);
    const plain = await render(found);
    expect(plain).toContain("An Admin looks at it in Sentroweb and decides.");
    expect(plain).not.toMatch(/Decide\]|Open Sentroweb/);
  });
  it("somebody without a contact is not run, and says why", async () => {
    const html = await render({ people: {}, officer: { ...person, contactId: null } });
    expect(html).toMatch(/no contact linked, so no results.*>Not run</);
    expect(html).not.toContain("/contacts/");
  });
  it("whoever can’t see contacts reads no result, not even that there is none", async () => {
    const html = await render({ people: null });
    expect(html).toContain("you can’t see contacts");
    expect(html.split(">Not run<")).toHaveLength(2);
  });
});
