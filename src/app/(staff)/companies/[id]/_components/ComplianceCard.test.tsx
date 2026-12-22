import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CompanyView } from "./company-view";
import { ComplianceCard } from "./ComplianceCard";

const blank = {
  formerName: null,
  dateOfNameChange: null,
  displayAlias: null,
  statusDate: null,
  registrationDate: null,
  lastAgmDate: null,
  lastArFiledDate: null,
  accountsDueDate: null,
  isGstRegistered: false,
  isRegisteredCharity: false,
};
const held = { ...blank, lastArFiledDate: new Date("2026-06-28T00:00:00Z"), accountsDueDate: new Date("2027-07-31T00:00:00Z") };
const render = (company: object, acra: unknown) =>
  renderToStaticMarkup(<ComplianceCard view={{ company, verification: { acra, bizfile: null, checked: { acra: true, bizfile: true } } } as unknown as CompanyView} />);

describe("ComplianceCard: ACRA is the source of truth", () => {
  const record = (annualReturnDate: string | null, accountDueDate: string | null) => ({ entityStatus: "Live", dataAsOf: "2026-12-15T00:00:00Z", annualReturnDate, accountDueDate });
  // The value printed beside one label, or undefined when the card has no such row.
  const value = (html: string, label: string) => html.match(new RegExp("<dt[^>]*>" + label + "</dt><dd[^>]*>(.*?)</dd>"))?.[1];

  it("shows ACRA's date when we hold none", () => {
    const html = render(blank, record("2026-03-15", "2027-07-31"));
    expect(value(html, "Accounts due")).toBe("31 Jul 2027");
    expect(value(html, "Last annual return filed")).toBe("15 Mar 2026");
    expect(value(html, "ACRA data as of")).toBe("15 Dec 2026");
  });

  it("shows only ACRA's date when ours differs", () => {
    const html = render(held, record("2026-03-15", "2026-07-31"));
    expect(value(html, "Last annual return filed")).toBe("15 Mar 2026");
    expect(value(html, "Accounts due")).toBe("31 Jul 2026");
    expect(html).not.toContain("ACRA has");
  });

  it("shows NIL when ACRA holds null or na, even if we hold a date", () => {
    const html = render(held, record("na", null));
    expect(value(html, "Last annual return filed")).toBe("NIL");
    expect(value(html, "Accounts due")).toBe("NIL");
  });

  it("shows our date, or Not set, when there is no ACRA record to read", () => {
    const ours = render(held, null);
    expect(value(ours, "Last annual return filed")).toBe("28 Jun 2026");
    expect(value(ours, "Accounts due")).toBe("31 Jul 2027");
    expect(value(ours, "ACRA data as of")).toBeUndefined();
    expect(value(render(blank, null), "Accounts due")).toBe("Not set");
  });

  it("shows Last AGM only when we hold a date, and never says what ACRA lacks", () => {
    for (const acra of [null, record(null, null)]) {
      const none = render(blank, acra);
      expect(value(none, "Last AGM")).toBeUndefined();
      expect(none).not.toContain("Not in ACRA data");
      const dated = render({ ...blank, lastAgmDate: new Date("2026-05-04T00:00:00Z") }, acra);
      expect(value(dated, "Last AGM")).toBe("4 May 2026");
      expect(dated).not.toContain("Not in ACRA data");
    }
  });
});
