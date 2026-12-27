import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { CompanyView } from "./company-view";
import { SummaryPeopleCard } from "./SummaryPeopleCard";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children?: React.ReactNode }) => <a href={href}>{children}</a> }));

vi.mock("@/lib/db/client", () => ({ db: {} }));

const NAME = "ZZ UX TEST Tan";
const SAME = { questions: [], joined: [], mayJoin: true, mayMakeContact: true, mayReadContacts: true };
const post = { id: "o1", name: NAME, role: "DIRECTOR", isCurrent: true, personKey: "contact:c1" };
const shares = { id: "h1", name: NAME, isCurrent: true, contactId: null, idNumberLast4: null, hasIdNumber: false, percentageHeld: "40" };

describe("SummaryPeopleCard", () => {
  // Regression (M1b): shares of another person of that name were shown as the director's.
  it("shows shares with the officer whose they are, and those that only have the name by themselves", () => {
    const subtitles = (view: object) => renderToStaticMarkup(<SummaryPeopleCard companyId="c1" view={view as CompanyView} same={SAME} />);
    expect(subtitles({ officers: [post], shareholders: [{ ...shares, name: "ZZ Tan S.", contactId: "c1", personKey: "contact:c1" }] })).toContain("Director · 40% shareholder");
    const apart = subtitles({ officers: [post], shareholders: [{ ...shares, personKey: "shareholder:h1" }] });
    expect(apart).not.toContain("40% shareholder");
    expect(apart).toContain("Shareholder · 40% · recorded by name only");
    // One with a number too short to show is not "by name only".
    expect(subtitles({ officers: [post], shareholders: [{ ...shares, hasIdNumber: true, personKey: "shareholder:h1" }] })).not.toContain("by name only");
    // Two people of one name are told apart by their numbers.
    const two = subtitles({ officers: [{ ...post, idNumberLast4: "567D" }], shareholders: [{ ...shares, hasIdNumber: true, idNumberLast4: "321F", personKey: "shareholder:h1" }] });
    expect(two).toContain("Director · ID ending 567D");
    expect(two).toContain("40% · ID ending 321F");
  });

  it("asks whether two entries of a name are one person, and shows what was said lately, with Undo", () => {
    const question = { keys: ["officer:o1", "shareholder:h1"] as [string, string], name: NAME, text: "The name " + NAME + " is here twice: Director, ID ending 567D; Shareholder, no ID number.", isCompany: false, hasContact: true, mergeOnly: false };
    const html = renderToStaticMarkup(<SummaryPeopleCard companyId="c1" view={{ officers: [post], shareholders: [{ ...shares, personKey: "shareholder:h1" }] } as unknown as CompanyView} same={{ ...SAME, questions: [question], joined: [{ joinId: "j1", name: "ZZ Lim", drafts: [] }] }} />);
    expect(html).toContain("Shareholder, no ID number. Same person?");
    expect(html).toContain("The two entries of ZZ Lim are one now.");
  });
});
