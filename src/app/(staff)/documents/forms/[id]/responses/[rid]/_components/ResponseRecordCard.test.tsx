import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ResponseRecordCard, type LinkView } from "./ResponseRecordCard";

vi.mock("../actions/link-response-record-action", () => ({ linkResponseRecordAction: async () => ({ ok: true, changed: true, intakeLinked: false }) }));
vi.mock("@/app/(staff)/_shared/search-link-contacts-action", () => ({ searchLinkContactsAction: async () => ({ ok: true, rows: [] }) }));
vi.mock("@/app/(staff)/_shared/search-company-options-action", () => ({ searchCompanyOptionsAction: async () => [] }));

vi.mock("@/components/ui/useToast", () => ({ useToast: () => ({ toast: () => {} }) }));

const NOT_LINKED: LinkView = { id: null, label: null, canChoose: true };
const ROWS = [["Reference", "ABCD1234"]] as const;

function render(company: LinkView, contact: LinkView, canUpdate: boolean) {
  return renderToStaticMarkup(
    <ResponseRecordCard formId="f1" submissionId="s1" canUpdate={canUpdate} company={company} contact={contact} rows={ROWS} />,
  );
}

describe("ResponseRecordCard", () => {
  it("says Not linked yet and offers to link a company and a contact", () => {
    const html = render(NOT_LINKED, NOT_LINKED, true);
    expect(html).toContain("Not linked yet");
    expect(html).toContain("Link company");
    expect(html).toContain("Link contact");
    expect(html).not.toContain("Remove link");
  });

  it("shows the name, with Change and Remove link, once linked", () => {
    const html = render({ id: "c1", label: "ZZ UX TEST Company", canChoose: true }, NOT_LINKED, true);
    expect(html).toContain("ZZ UX TEST Company");
    expect(html).toContain("Change");
    expect(html).toContain("Remove link");
  });

  it("says a record the person may not view is linked, without its name", () => {
    const html = render({ id: null, label: "Linked (you can't view this company)", canChoose: false }, NOT_LINKED, true);
    expect(html).toContain("Linked (you can&#x27;t view this company)");
    // Removing needs no read on the record; choosing another one does.
    expect(html).toContain("Remove link");
    expect(html).not.toContain("Change");
  });

  it("shows no buttons to a reader who cannot update the form", () => {
    const html = render(NOT_LINKED, { id: "k1", label: "ZZ UX TEST Contact", canChoose: true }, false);
    expect(html).toContain("ZZ UX TEST Contact");
    expect(html).not.toContain("Change");
    expect(html).not.toContain("Link company");
  });

  it("keeps the other rows after the two links", () => {
    const html = render(NOT_LINKED, NOT_LINKED, true);
    expect(html.indexOf("Contact")).toBeLessThan(html.indexOf("ABCD1234"));
  });
});
