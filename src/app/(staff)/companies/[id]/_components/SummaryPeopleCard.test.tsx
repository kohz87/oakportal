import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { CompanyView } from "./company-view";
import { SummaryPeopleCard } from "./SummaryPeopleCard";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children?: React.ReactNode }) => <a href={href}>{children}</a> }));

const NAME = "ZZ UX TEST Tan";
const post = { id: "o1", name: NAME, role: "DIRECTOR", isCurrent: true, personKey: "contact:c1" };
const shares = { id: "h1", name: NAME, isCurrent: true, contactId: null, idNumberLast4: null, percentageHeld: "40" };

describe("SummaryPeopleCard", () => {
  // Regression (M1b): shares of another person of that name were shown as the director's.
  it("shows shares with the officer whose they are, and those that only have the name by themselves", () => {
    const subtitles = (view: object) => renderToStaticMarkup(<SummaryPeopleCard companyId="c1" view={view as CompanyView} />);
    expect(subtitles({ officers: [post], shareholders: [{ ...shares, name: "ZZ Tan S.", contactId: "c1", personKey: "contact:c1" }] })).toContain("Director · 40% shareholder");
    const apart = subtitles({ officers: [post], shareholders: [{ ...shares, personKey: "shareholder:h1" }] });
    expect(apart).not.toContain("40% shareholder");
    expect(apart).toContain("Shareholder · 40% · recorded by name only");
  });
});
