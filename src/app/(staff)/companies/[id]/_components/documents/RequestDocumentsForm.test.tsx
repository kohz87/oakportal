import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../actions/create-document-request-action", () => ({ createDocumentRequestAction: async () => null }));

import { RequestDocumentsForm } from "./RequestDocumentsForm";

describe("Request documents with nobody to send to", () => {
  const html = renderToStaticMarkup(<RequestDocumentsForm companyId="co1" contacts={[]} onDone={() => {}} />);
  it("links to adding a contact", () => {
    expect(html).toContain('href="/companies/co1?tab=contacts"');
    expect(html).toContain("Link a contact");
  });
  it("says why Send request cannot be used", () => {
    expect(html).toMatch(/aria-disabled="true"/);
    expect(html).toContain("Link a contact first");
    expect(html).toContain("Send request is off until a contact with an email address is linked");
  });
});
