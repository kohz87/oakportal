import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CompanyFact } from "./CompanyFact";
import { CompanyFacts } from "./CompanyFacts";

describe("CompanyFact", () => {
  it("renders the label before the value and passes the title", () => {
    const html = renderToStaticMarkup(
      <CompanyFact label="Client stage" title="Set by the team">
        <b>Active</b>
      </CompanyFact>,
    );
    expect(html).toContain('title="Set by the team"');
    expect(html.indexOf("Client stage")).toBeLessThan(html.indexOf("<b>Active</b>"));
  });
});

describe("CompanyFacts", () => {
  it("wraps five facts in one group named Client facts", () => {
    const html = renderToStaticMarkup(
      <CompanyFacts>
        {["Client stage", "ACRA entity status", "Relationship owner", "Risk assessment", "SharePoint folder"].map((label) => (
          <CompanyFact key={label} label={label}>
            x
          </CompanyFact>
        ))}
      </CompanyFacts>,
    );
    expect(html).toContain('role="group" aria-label="Client facts"');
    expect(html.match(/class="co-fact"/g)?.length).toBe(5);
  });
});
