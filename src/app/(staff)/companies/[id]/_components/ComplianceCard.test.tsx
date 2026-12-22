import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CompanyView } from "./company-view";
import { ComplianceCard } from "./ComplianceCard";

const company = {
  formerName: null,
  dateOfNameChange: null,
  displayAlias: null,
  statusDate: null,
  registrationDate: null,
  lastAgmDate: null,
  lastArFiledDate: new Date("2026-06-28T00:00:00Z"),
  accountsDueDate: new Date("2027-07-31T00:00:00Z"),
  isGstRegistered: false,
  isRegisteredCharity: false,
};
const render = (acra: unknown) => renderToStaticMarkup(<ComplianceCard view={{ company, verification: { acra, bizfile: null, checked: { acra: true, bizfile: true } } } as unknown as CompanyView} />);

describe("ComplianceCard and ACRA", () => {
  it("shows the date of the ACRA data and, where ACRA's date differs, ACRA's date beside ours", () => {
    const html = render({ entityStatus: "Live", dataAsOf: "2026-12-15T00:00:00Z", annualReturnDate: "2026-03-15", accountDueDate: "2027-07-31" });
    expect(html).toContain("ACRA data as of");
    expect(html).toContain("15 Dec 2026");
    expect(html).toContain("28 Jun 2026 (ACRA has 15 Mar 2026)");
    expect(html).toContain("31 Jul 2027</dd>");
  });
  it("says Last AGM is not in ACRA data", () => {
    expect(render(null)).toContain("Not set · Not in ACRA data");
  });
  it("shows no ACRA lines when the company has no ACRA record, or when ACRA has na", () => {
    const none = render(null);
    expect(none).not.toContain("ACRA data as of");
    expect(none).not.toContain("ACRA has");
    expect(render({ entityStatus: "Live", dataAsOf: "2026-12-15", annualReturnDate: "na", accountDueDate: null })).not.toContain("ACRA has");
  });
});
