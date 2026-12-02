import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TabBadge } from "./TabBadge";

describe("TabBadge", () => {
  it("gives the count a tooltip and hidden full text saying what it counts, without aria-label on a plain span", () => {
    const html = renderToStaticMarkup(<TabBadge badge={{ count: 2, label: "new form responses waiting for review" }} />);
    expect(html).toContain('title="2 new form responses waiting for review"');
    expect(html).toContain('<span aria-hidden="true">2</span>');
    expect(html).toContain('<span class="sr-only"> 2 new form responses waiting for review</span>');
    expect(html).not.toContain("aria-label");
  });
  it("shows a bare count when there is no label", () => {
    const html = renderToStaticMarkup(<TabBadge badge={{ count: 3 }} />);
    expect(html).not.toContain("aria-hidden");
    expect(html).not.toContain("sr-only");
  });
  it("marks an overdue count red", () => {
    expect(renderToStaticMarkup(<TabBadge badge={{ count: 1, tone: "red", label: "overdue deadline" }} />)).toContain('class="n red"');
  });
});
