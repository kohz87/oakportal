import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/score/ScoreWorkingSlot", () => ({ ScoreWorkingSlot: ({ view }: { view?: string }) => <i data-strip={view} /> }));
vi.mock("./CompanyTabs", () => ({ CompanyTabs: () => null }));
vi.mock("./CompanyNewTask", () => ({ CompanyNewTask: () => <span>New task</span> }));
vi.mock("./CompanyMoreMenu", () => ({ CompanyMoreMenu: () => <span>More menu</span> }));
vi.mock("./CompanyHeadMenuItems", () => ({ CompanyHeadMenuItems: () => null }));
vi.mock("./StageFact", () => ({ StageFact: (props: { canChange: boolean }) => <span data-stage-can={String(props.canChange)}>Stage value</span> }));
vi.mock("./OwnerFact", () => ({ OwnerFact: (props: { canChange: boolean; ownerName: string | null }) => <span data-owner-can={String(props.canChange)}>{props.ownerName ?? "Unassigned"}</span> }));
vi.mock("next/link", () => ({ default: (props: { href: string; children?: unknown }) => <a href={props.href}>{props.children as string}</a> }));

import type { CompanyView } from "./company-view";
import { CompanyHead } from "./CompanyHead";

interface Options {
  incorporationDate?: Date;
  uen?: string;
  acra?: { entityStatus: string; dataAsOf: string } | null;
  riskRating?: string;
  folder?: { folderName: string; folderWebUrl: string } | null;
  canUpdate?: boolean;
  sharePointOn?: boolean;
  search?: string;
}

// The company as the head reads it (made-up data).
const render = (o: Options = {}) => {
  const view = {
    company: {
      name: "ZZ UX TEST Pte. Ltd.",
      uen: o.uen ?? "209999001Z",
      status: "LIVE",
      stage: "ACTIVE",
      riskRating: o.riskRating ?? "NOT_RATED",
      incorporationDate: o.incorporationDate ?? new Date("2015-03-15T00:00:00Z"),
      financialYearEndDay: 31,
      financialYearEndMonth: 12,
      ownerName: null,
      ownerUserId: null,
    },
    verification: { acra: o.acra ?? null, bizfile: null, checked: { acra: true, bizfile: true } },
    sharePointFolder: o.folder ?? null,
  } as unknown as CompanyView;
  return renderToStaticMarkup(<CompanyHead companyId="c1" view={view} tab="overview" search={o.search} ownerOptions={[]} sharePointOn={o.sharePointOn} canUpdate={o.canUpdate ?? true} />);
};

describe("CompanyHead", () => {
  it("titles the page with the name and the UEN, and keeps the bare name for Ask Score", () => {
    const html = render();
    expect(html).toContain('ZZ UX TEST Pte. Ltd. <span class="co-uen">(UEN: 209999001Z)</span></h1>');
    expect(html).toContain('title="ZZ UX TEST Pte. Ltd. (UEN: 209999001Z)"');
    expect(html).toContain('data-client-name="ZZ UX TEST Pte. Ltd."');
  });
  it("shows only the name when there is no UEN", () => {
    const html = render({ uen: "  " });
    expect(html).toContain(">ZZ UX TEST Pte. Ltd.</h1>");
    expect(html).not.toContain("UEN");
  });
  it("shows the crumb, Edit and New task, and the overflow menu", () => {
    const html = render();
    expect(html).toContain('<a href="/companies">Companies</a> / ZZ UX TEST Pte. Ltd.');
    expect(html).toContain('href="/companies/c1/edit"');
    expect(html).toContain("New task");
    expect(html).toContain("More menu");
  });
  it("has the Back button, to the companies list until the page it was opened from is known", () => {
    expect(render()).toMatch(/<a href="\/companies"><svg(?:(?!<\/a>).)*<\/svg> Back<\/a>/);
  });
  it("lists the five facts in order", () => {
    const html = render();
    const labels = ["Client stage", "ACRA entity status", "Relationship owner", "Risk assessment", "SharePoint folder"];
    const at = labels.map((label) => html.indexOf(">" + label + "<"));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
  it("no longer shows the old sub-line, stage chips, owner button or SharePoint pill", () => {
    const html = render({ folder: { folderName: "ZZ folder", folderWebUrl: "https://firm.sharepoint.example/ZZ" } });
    for (const gone of ["FYE", "Owner Unassigned", ">Not verified<", "Lifecycle stage", "Change owner", "SharePoint folder linked", "Not rated"]) expect(html).not.toContain(gone);
  });
  it("says Not available for the ACRA entity status without a source, and ACRA's status with a record", () => {
    expect(render()).toContain("<b>Not available</b>");
    expect(render({ acra: { entityStatus: "Struck Off", dataAsOf: "2026-11-27" } })).toContain("<b>Struck off</b>");
  });
  it("words the risk as Not assessed and links it to Screening", () => {
    const html = render();
    expect(html).toContain("Not assessed");
    expect(html).toContain('href="/companies/c1?tab=screening"');
    expect(render({ riskRating: "HIGH" })).toContain("High risk");
  });
  it("shows the SharePoint folder as Not linked, or by name", () => {
    expect(render()).toContain("Not linked");
    expect(render({ folder: { folderName: "ZZ folder", folderWebUrl: "https://firm.sharepoint.example/ZZ" } })).toContain("ZZ folder");
  });
  it("shows a Not yet incorporated pill for a future incorporation date", () => {
    expect(render({ incorporationDate: new Date("2999-03-15T00:00:00Z") })).toContain("Not yet incorporated");
  });
  it("shows none for a past date", () => {
    expect(render()).not.toContain("Not yet incorporated");
  });
  // Regression: the stage and owner used to show to everybody, and a person without companies:update got an error on pressing one.
  it("without the right to update, stage and owner are plain text; with it they are menus", () => {
    const without = render({ canUpdate: false });
    expect(without).toContain('data-stage-can="false"');
    expect(without).toContain('data-owner-can="false"');
    const withRight = render({ canUpdate: true });
    expect(withRight).toContain('data-stage-can="true"');
    expect(withRight).toContain('data-owner-can="true"');
  });
  it("hands the page's search to the strip, so another tab does not wait for Score", () => {
    expect(render({ search: "tab=billing" })).toContain('data-strip="tab=billing"');
  });
});
