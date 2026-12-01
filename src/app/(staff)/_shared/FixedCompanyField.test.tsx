import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FixedCompanyField } from "./FixedCompanyField";

describe("FixedCompanyField", () => {
  it("shows the company name read only and sends its id", () => {
    const html = renderToStaticMarkup(<FixedCompanyField company={{ id: "c1", name: "Kopi Lane Holdings Pte Ltd" }} />);
    expect(html).toContain('value="Kopi Lane Holdings Pte Ltd"');
    expect(html).toContain("readOnly");
    expect(html).toContain('type="hidden" name="companyId" value="c1"');
  });

  it("takes another label", () => {
    expect(renderToStaticMarkup(<FixedCompanyField company={{ id: "c1", name: "A" }} label="Client" />)).toContain("Client");
  });
});
