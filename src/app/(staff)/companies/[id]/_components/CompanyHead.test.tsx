import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
vi.mock("@/components/score/ScoreWorkingSlot", () => ({ ScoreWorkingSlot: () => null }));
vi.mock("./CompanyTabs", () => ({ CompanyTabs: () => null }));
vi.mock("./CompanyNewTask", () => ({ CompanyNewTask: () => null }));
vi.mock("./OwnerChangeButton", () => ({ OwnerChangeButton: () => null }));
vi.mock("./StageChips", () => ({ StageChips: () => null }));
vi.mock("next/link", () => ({ default: (props: { href: string; children?: unknown }) => <a href={props.href}>{props.children as string}</a> }));

import type { CompanyView } from "./company-view";
import { CompanyHead } from "./CompanyHead";

// The company as the head reads it, with only the incorporation date varying.
const render = (incorporationDate: Date, sharePoint?: { on: boolean }) => {
  const view = {
    company: { name: "Kopi Lane", uen: "209999001Z", status: "LIVE", stage: "ACTIVE", riskRating: "LOW", incorporationDate, financialYearEndDay: 31, financialYearEndMonth: 12, ownerName: null, ownerUserId: null },
    verification: { acra: null, bizfile: null, checked: { acra: true, bizfile: true } },
    sharePointFolder: sharePoint ? { folderWebUrl: "https://firm.sharepoint.example/Clients/Kopi" } : null,
  } as unknown as CompanyView;
  return renderToStaticMarkup(<CompanyHead companyId="c1" view={view} tab="overview" ownerOptions={[]} sharePointOn={sharePoint?.on} />);
};

describe("CompanyHead", () => {
  it("shows a Not yet incorporated pill for a future incorporation date", () => {
    expect(render(new Date("2999-03-15T00:00:00Z"))).toContain("Not yet incorporated");
  });
  it("shows none for a past date", () => {
    expect(render(new Date("2015-03-15T00:00:00Z"))).not.toContain("Not yet incorporated");
  });
  it("shows the Sentroweb check as coming after launch, not as needing a connector", () => {
    const html = render(new Date("2015-03-15T00:00:00Z"));
    expect(html).toContain("Sentroweb check");
    expect(html).toContain("Comes after launch");
    expect(html).not.toContain("Needs the");
  });
  it("links the SharePoint pill to the folder only while SharePoint is on", () => {
    const past = new Date("2015-03-15T00:00:00Z");
    expect(render(past, { on: true })).toContain('href="https://firm.sharepoint.example/Clients/Kopi"');
    const off = render(past, { on: false });
    expect(off).toContain("SharePoint folder linked");
    expect(off).not.toContain("firm.sharepoint.example");
  });
});
