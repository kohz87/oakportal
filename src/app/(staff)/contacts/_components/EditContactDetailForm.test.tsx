import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { EditContactDetailForm } from "./EditContactDetailForm";

vi.mock("../actions/update-contact-detail-action", () => ({ updateContactDetailAction: async () => ({ ok: true }) }));

const EMAIL = { id: "d1", detailType: "EMAIL", value: "wei@zz-test.example", label: "Work" };

const render = (detail: { id: string; detailType: string; value: string; label: string | null }) =>
  renderToStaticMarkup(<EditContactDetailForm contactId="c1" detail={detail} onDone={() => {}} />);

describe("EditContactDetailForm", () => {
  it("names the value field by the detail type", () => {
    expect(render(EMAIL)).toContain(">Email<");
    expect(render({ ...EMAIL, detailType: "PHONE", value: "+65 8000 0001" })).toContain(">Phone<");
    expect(render({ ...EMAIL, detailType: "WEBSITE", value: "zz-test.example" })).toContain(">Web address<");
  });

  it("posts the contact and detail ids as hidden fields, and no company flag", () => {
    const html = render(EMAIL);
    expect(html).toMatch(/<input[^>]*name="contactId"[^>]*value="c1"|<input[^>]*value="c1"[^>]*name="contactId"/);
    expect(html).toMatch(/<input[^>]*name="detailId"[^>]*value="d1"|<input[^>]*value="d1"[^>]*name="detailId"/);
    expect(html).not.toContain('name="companyTied"');
  });

  it("prefills the value and the purpose", () => {
    const html = render(EMAIL);
    expect(html).toContain('value="wei@zz-test.example"');
    expect(html).toContain('value="Work"');
  });

  it("has a Cancel button and exactly one primary Save detail button", () => {
    const html = render(EMAIL);
    expect(html).toContain(">Cancel<");
    expect(html.match(/>Save detail</g)).toHaveLength(1);
  });
});
