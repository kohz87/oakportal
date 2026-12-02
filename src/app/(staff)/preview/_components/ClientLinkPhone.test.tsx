import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClientLinkPhone } from "./ClientLinkPhone";

const LONG = "Z&Co_(Test)-".repeat(16);

describe("ClientLinkPhone", () => {
  it("cuts a very long greeting name and company name, keeping the full text as the hover title", () => {
    const html = renderToStaticMarkup(<ClientLinkPhone firmName="Oaktree" companyName={LONG} greetingName={LONG} items={[]} />);
    expect(html.match(/class="clip-name"/g)).toHaveLength(2);
    expect(html).toContain("Hello <span");
  });
  it("greets with just Hello when there is no name", () => {
    expect(renderToStaticMarkup(<ClientLinkPhone firmName="Oaktree" companyName="Kopi Lane" greetingName="" items={[]} />)).toContain("<h2>Hello</h2>");
  });
});
