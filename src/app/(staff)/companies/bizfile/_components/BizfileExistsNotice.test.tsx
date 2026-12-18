import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions/review-for-existing-company-action", () => ({ reviewBizfileForExistingCompanyAction: vi.fn() }));

import { BizfileExistsNotice } from "./BizfileExistsNotice";

const NAME = "ZZ UX TEST Holdings Pte. Ltd.";

describe("BizfileExistsNotice", () => {
  it("names the company in the sentence and in the review button", () => {
    const html = renderToStaticMarkup(<BizfileExistsNotice documentId="d1" companyId="c1" companyName={NAME} />);
    expect(html).toContain("Review for this company");
    expect(html).not.toContain("Review it for");
    expect(html).toContain(NAME + " is already in Oakportal");
  });
  it("links to the company and to the vault copy of the BizFile", () => {
    const html = renderToStaticMarkup(<BizfileExistsNotice documentId="d1" companyId="c1" companyName={NAME} />);
    expect(html).toContain('href="/companies/c1"');
    expect(html).toContain('href="/documents/vault/d1"');
  });
  it("says that no new company was made", () => {
    const html = renderToStaticMarkup(<BizfileExistsNotice documentId="d1" companyId="c1" companyName={NAME} />);
    expect(html).toContain("no new company was made");
  });
});
