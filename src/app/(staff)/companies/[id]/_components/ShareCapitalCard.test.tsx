import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions/update-share-capital-action", () => ({ updateShareCapitalAction: vi.fn() }));

import type { CompanyView } from "./company-view";
import { ShareCapitalCard } from "./ShareCapitalCard";

// A made-up company with one paid-up ordinary line.
const view = {
  company: { paidUpCapitalCents: "10000000", paidUpCapitalCurrency: "SGD" },
  shareCapital: [
    { id: "a", shareClass: "ORDINARY", currency: "SGD", numberOfShares: "100000", totalValueCents: "10000000", parValue: null, isTreasury: false, isPaidUp: true, effectiveDate: null },
  ],
} as unknown as CompanyView;

describe("ShareCapitalCard", () => {
  it("shows the Edit action, filled with the paid-up line, to a person who may update the company", () => {
    const html = renderToStaticMarkup(<ShareCapitalCard companyId="c1" view={view} canEdit />);
    expect(html).toContain(">Edit<");
    expect(html).toContain("Share capital");
  });

  it("gives every live line its own Edit, and Add capital only when there are no lines", () => {
    const two = {
      company: view.company,
      shareCapital: [
        { ...view.shareCapital[0] },
        { id: "b", shareClass: "PREFERENCE", currency: "USD", numberOfShares: "5", totalValueCents: "500", parValue: null, isTreasury: false, isPaidUp: true, effectiveDate: null },
      ],
    } as unknown as CompanyView;
    const html = renderToStaticMarkup(<ShareCapitalCard companyId="c1" view={two} canEdit />);
    expect(html.match(/>Edit</g)).toHaveLength(2);
    expect(html).not.toContain("Add capital");
    const none = renderToStaticMarkup(<ShareCapitalCard companyId="c1" view={{ ...view, shareCapital: [] } as unknown as CompanyView} canEdit />);
    expect(none).toContain("Add capital");
    expect(none).not.toContain(">Edit<");
  });

  it("shows no Edit action to a person who may not", () => {
    expect(renderToStaticMarkup(<ShareCapitalCard companyId="c1" view={view} />)).not.toContain(">Edit<");
    expect(renderToStaticMarkup(<ShareCapitalCard companyId="c1" view={view} canEdit={false} />)).not.toContain(">Edit<");
  });
});
