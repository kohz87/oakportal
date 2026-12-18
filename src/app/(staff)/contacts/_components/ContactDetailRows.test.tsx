import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ContactDetailRows, type ContactDetailRowData } from "./ContactDetailRows";

vi.mock("./EditContactDetailButton", () => ({ EditContactDetailButton: () => <button type="button">Edit</button> }));

const HARBOUR = [{ id: "co1", name: "ZZ UX TEST Harbour Pte. Ltd." }];
const LEADING = [["Nationality", "Not recorded"] as const];

const render = (details: ContactDetailRowData[], companies = HARBOUR) =>
  renderToStaticMarkup(<ContactDetailRows contactId="c1" details={details} companies={companies} leading={LEADING} />);

describe("ContactDetailRows", () => {
  it("marks Main once per type, on the primary general row", () => {
    const html = render([
      { id: "e1", detailType: "EMAIL", value: "first@zz-test.example", label: null },
      { id: "e2", detailType: "EMAIL", value: "main@zz-test.example", label: null, isPrimary: true },
      { id: "p1", detailType: "PHONE", value: "+65 8000 0001", label: null },
    ]);
    expect(html.match(/>Main</g)).toHaveLength(2);
    expect(html).toMatch(/main@zz-test\.example<\/a><span class="pill[^"]*" title="Main">/);
    expect(html).toContain('first@zz-test.example</a><button type="button">Edit</button></span></dd>');
  });

  it("has no Edit buttons for someone who may not edit, and lines them up at the row's end", () => {
    const details = [{ id: "e1", detailType: "EMAIL", value: "wei@zz-main.example", label: null }];
    expect(render(details)).toContain(">Edit</button>");
    expect(renderToStaticMarkup(<ContactDetailRows contactId="c1" canEdit={false} details={details} companies={HARBOUR} leading={LEADING} />)).not.toContain(">Edit</button>");
    expect(readFileSync("src/styles/data.css", "utf8")).toContain(".kv .kv-edit{margin-left:auto}");
  });

  it("gives a company block its heading and both values", () => {
    const html = render([
      { id: "e1", detailType: "EMAIL", value: "wei@zz-main.example", label: null, isPrimary: true },
      { id: "ce", detailType: "EMAIL", value: "wei@zz-harbour.example", label: null, companyId: "co1" },
      { id: "cp", detailType: "PHONE", value: "+65 8000 0002", label: null, companyId: "co1" },
    ]);
    expect(html).toContain('<h3 class="kv-group">ZZ UX TEST Harbour Pte. Ltd.</h3>');
    expect(html).toContain("wei@zz-harbour.example");
    expect(html).toContain("+65 8000 0002");
  });

  it("shows no company heading without company rows", () => {
    const html = render([{ id: "e1", detailType: "EMAIL", value: "wei@zz-main.example", label: null }]);
    expect(html).not.toContain("kv-group");
  });

  it("names a company row with no known company Company", () => {
    const html = render([{ id: "ce", detailType: "EMAIL", value: "wei@zz-harbour.example", label: null, companyId: "gone" }], []);
    expect(html).toContain('<h3 class="kv-group">Company</h3>');
  });

  it("renders only the leading rows when there are no details", () => {
    const html = render([]);
    expect(html).toContain("Nationality");
    expect(html).not.toContain(">Email<");
    expect(html).not.toContain(">Phone<");
  });
});
