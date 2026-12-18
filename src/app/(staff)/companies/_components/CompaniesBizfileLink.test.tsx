import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CompaniesBizfileLink } from "./CompaniesBizfileLink";

describe("CompaniesBizfileLink", () => {
  it("offers From BizFile, opening on New company, to people who may add companies, and only that one action", () => {
    const html = renderToStaticMarkup(<CompaniesBizfileLink canCreate />);
    expect(html).toContain("From BizFile");
    expect(html).toContain('href="/companies/bizfile?for=new"');
    expect(html).not.toContain("Upload BizFile");
    expect(html.match(/<a /g)).toHaveLength(1);
  });
  it("offers Upload BizFile to everyone else, with no New company link", () => {
    const html = renderToStaticMarkup(<CompaniesBizfileLink canCreate={false} />);
    expect(html).toContain("Upload BizFile");
    expect(html).toContain('href="/companies/bizfile"');
    expect(html).not.toContain("for=new");
  });
});
