import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { CompanyView } from "./company-view";
import { OfficersCard } from "./OfficersCard";
import { ShareholdersCard } from "./ShareholdersCard";

vi.mock("./AddOfficerButton", () => ({ AddOfficerButton: () => null }));
vi.mock("./EndOfficerButton", () => ({ EndOfficerButton: () => null }));
vi.mock("./AddShareholderButton", () => ({ AddShareholderButton: () => null }));
vi.mock("./RemoveShareholderButton", () => ({ RemoveShareholderButton: () => null }));

const people = [
  { id: "a", name: "ZZ Linked", contactId: "c1" },
  { id: "b", name: "ZZ Removed", contactId: "c2" },
  { id: "c", name: "ZZ Nobody", contactId: null },
];
const view = {
  officers: people.map((one) => ({ ...one, role: "DIRECTOR", isCurrent: true, appointmentDate: null, cessationDate: null })),
  shareholders: people.map((one) => ({ ...one, numberOfShares: "10", percentageHeld: "10", isCurrent: true })),
  openContactIds: ["c1"],
} as unknown as CompanyView;

describe("names of officers and shareholders", () => {
  it.each([["officers", OfficersCard], ["shareholders", ShareholdersCard]] as const)("lead to the contact, for %s, only where there is one to open", (_which, CardOf) => {
    const html = renderToStaticMarkup(<CardOf companyId="zz" view={view} contactOptions={[]} />);
    expect(html).toContain('<a href="/contacts/c1">ZZ Linked</a>');
    expect(html).toContain("<b>ZZ Removed</b>");
    expect(html).toContain("<b>ZZ Nobody</b>");
    expect(html.match(/href="\/contacts\//g)).toHaveLength(1);
  });
});
