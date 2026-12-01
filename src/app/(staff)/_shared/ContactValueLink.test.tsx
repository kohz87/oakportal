import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContactValueLink } from "./ContactValueLink";

describe("ContactValueLink", () => {
  it("makes an email a mailto link", () => {
    expect(renderToStaticMarkup(<ContactValueLink kind="email" value="mei@example.com" />)).toContain('href="mailto:mei@example.com"');
  });
  it("makes a phone a tel link in the one house format", () => {
    const html = renderToStaticMarkup(<ContactValueLink kind="phone" value="+65 86149726" />);
    expect(html).toContain('href="tel:+6586149726"');
    expect(html).toContain("+65 8614 9726");
  });
  it("shows a dash for nothing", () => {
    expect(renderToStaticMarkup(<ContactValueLink kind="phone" value="" />)).toBe("—");
    expect(renderToStaticMarkup(<ContactValueLink kind="email" value={null} />)).toBe("—");
  });
});
