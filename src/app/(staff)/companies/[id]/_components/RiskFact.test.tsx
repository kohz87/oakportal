import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { RiskFact } from "./RiskFact";

vi.mock("next/link", () => ({ default: (props: { href: string; className?: string; children?: unknown }) => <a href={props.href} className={props.className}>{props.children as string}</a> }));

describe("RiskFact", () => {
  it("says Not assessed for an unrated company and links to the Screening tab", () => {
    const html = renderToStaticMarkup(<RiskFact companyId="c1" riskRating="NOT_RATED" />);
    expect(html).toContain("<b>Not assessed</b>");
    expect(html).toMatch(/href="[^"]*\?tab=screening"/);
  });

  it("says High risk for a high rating", () => {
    expect(renderToStaticMarkup(<RiskFact companyId="c1" riskRating="HIGH" />)).toContain("<b>High risk</b>");
  });
});
