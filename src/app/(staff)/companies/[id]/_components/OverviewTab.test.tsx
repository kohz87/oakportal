import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/server/companies/same-person/load-same-person", () => ({ loadSamePerson: async () => ({ questions: [], joined: [], mayJoin: true, mayMakeContact: true, mayReadContacts: true }) }));
vi.mock("./load-overview-data", () => ({ loadOverviewData: vi.fn() }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn(async () => true) }));

import { loadOverviewData } from "./load-overview-data";
import { OverviewTab } from "./OverviewTab";
import type { CompanyView } from "./company-view";

describe("OverviewTab card grid", () => {
  // A made-up company with every section readable; a test turns one off by overriding the fixture.
  const fixture = (overrides: Record<string, unknown> = {}) => ({
    deadlines: [],
    services: [],
    envelopes: { counts: { wait: 0, done: 0 }, rows: [] },
    billing: [],
    tasks: { rows: [], open: 0 },
    vault: [],
    generated: [],
    audit: [],
    fees: [],
    periods: [],
    ...overrides,
  });

  const view = {
    company: { name: "ZZ UX TEST Pte. Ltd.", status: "ACTIVE", incorporationDate: null, financialYearEndDay: 31, financialYearEndMonth: 12 },
    addresses: [],
    verification: { acra: null, bizfile: null, checked: { acra: true, bizfile: true } },
    officers: [],
    shareholders: [],
    shareCapital: [],
    contacts: [],
  } as unknown as CompanyView;

  const ctx = { userId: "u1" } as never;

  const render = async (overrides: Record<string, unknown> = {}, shown: CompanyView = view): Promise<string> => {
    vi.mocked(loadOverviewData).mockResolvedValue(fixture(overrides) as never);
    return renderToStaticMarkup(await OverviewTab({ companyId: "c1", view: shown, ctx }));
  };

  const heading = (title: string) => "<h2>" + title + "</h2>";

  it("places the cards in the planned order", async () => {
    const html = await render();
    const order = ["Company profile", "Share capital", "People", "Tasks", "Compliance", "Services", "Billing", "Documents", "Activity"].map((title) =>
      html.indexOf(heading(title)),
    );
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("gives Company profile two columns, Documents three and Activity the last cell", async () => {
    const html = await render();
    expect(html).toContain('class="ov-grid"');
    expect(html).toContain('class="card ov-2"');
    expect(html).toContain('class="card ov-3"');
    expect(html).toContain('class="card ov-last"');
    expect(html.indexOf('class="card ov-2"')).toBeLessThan(html.indexOf(heading("Share capital")));
  });

  it("leaves out the Tasks card without tasks, and the grid still renders", async () => {
    const html = await render({ tasks: null });
    expect(html).not.toContain(heading("Tasks"));
    expect(html).toContain(heading("Compliance"));
  });

  it("leaves out the Billing card without billing, and the grid still renders", async () => {
    const html = await render({ billing: null });
    expect(html).not.toContain(heading("Billing"));
    expect(html).toContain('class="ov-grid"');
    expect(html).toContain(heading("Share capital"));
  });

  it("opens the Tasks tab from the Open tasks tile before the cards", async () => {
    const html = await render();
    const tile = html.indexOf('href="/companies/c1?tab=tasks"');
    expect(tile).toBeGreaterThanOrEqual(0);
    expect(tile).toBeLessThan(html.indexOf(heading("Company profile")));
  });

  it("widens the neighbour of a hidden card: Compliance when Tasks is hidden, Services when Billing is hidden", async () => {
    const card = (html: string, title: string) => html.slice(html.lastIndexOf("<section", html.indexOf(heading(title))), html.indexOf(heading(title)));
    const all = await render();
    expect(card(all, "Services")).not.toContain("ov-2");
    expect(card(await render({ billing: null }), "Services")).toContain("ov-2");
    const noTasks = await render({ tasks: null });
    expect(card(noTasks, "Compliance")).toContain("ov-2");
    expect(card(noTasks, "Services")).not.toContain("ov-2");
    expect(card(await render({ billing: null }), "Compliance")).not.toContain("ov-2");
    const both = await render({ tasks: null, billing: null });
    expect(card(both, "Services")).toContain("ov-2");
    expect(card(both, "Compliance")).toContain("ov-2");
  });

  it("shows the First FYE from the stored first period the loader read", async () => {
    const incorporated = { ...view, company: { ...view.company, incorporationDate: "2025-03-04T00:00:00.000Z" } } as unknown as CompanyView;
    const periods = [{ periodStart: new Date("2025-03-04T00:00:00.000Z"), periodEnd: new Date("2026-06-30T00:00:00.000Z") }];
    expect(await render({ periods }, incorporated)).toContain("<dt>First FYE</dt><dd>30 Jun 2026</dd>");
    expect(await render({}, incorporated)).toContain("<dt>First FYE</dt><dd>31 Dec 2025</dd>");
  });
});
