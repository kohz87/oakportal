import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("./ContactRowActions", () => ({ ContactRowActions: () => <button>Unlink</button> }));
vi.mock("./LinkContactButton", () => ({ LinkContactButton: () => null }));

import { ContactsTab } from "./ContactsTab";
import type { CompanyView } from "./company-view";

// A company with one director link to the given contact (null when the contact was removed).
const view = (contact: { id: string; fullName: string; contactType: string } | null) =>
  ({
    canReadContacts: true,
    contactCount: 1,
    contacts: [{ id: "l1", relationship: "DIRECTOR", isPrimary: false, isPoc: false, contact, email: "zz@example.com", phone: null }],
  }) as unknown as CompanyView;

// A contact row opens the contact, so its name is the link to the contact page.
describe("ContactsTab rows", () => {
  it("opens the contact from its row", () => {
    const html = renderToStaticMarkup(<ContactsTab companyId="c1" view={view({ id: "p1", fullName: "ZZ Test Person", contactType: "INDIVIDUAL" })} />);
    expect(html).toMatch(/<tr[^>]*class="click"/);
    expect(html).toMatch(/<a[^>]*href="\/contacts\/p1"[^>]*class="row-link"[^>]*>ZZ Test Person<\/a>/);
  });

  it("does not link a row whose contact was removed", () => {
    const html = renderToStaticMarkup(<ContactsTab companyId="c1" view={view(null)} />);
    expect(html).toContain("<b>Contact removed</b>");
    expect(html).not.toContain("row-link");
    expect(html).not.toContain('class="click"');
  });
});
