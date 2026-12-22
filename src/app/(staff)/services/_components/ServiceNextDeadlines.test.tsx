import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ServiceNextDeadlines } from "./ServiceNextDeadlines";

const deadline = { id: "d1", milestoneKey: "agm-due", dueDay: "2026-12-31", status: "OPEN", timing: null };

describe("ServiceNextDeadlines", () => {
  // Regression: the drawer showed the stored key, such as "agm-due".
  it("names a deadline by its rule, or in plain words when the rule has no name", () => {
    expect(renderToStaticMarkup(<ServiceNextDeadlines deadlines={[{ ...deadline, ruleName: "Annual general meeting" }]} />)).toContain("<b>Annual general meeting</b>");
    const html = renderToStaticMarkup(<ServiceNextDeadlines deadlines={[{ ...deadline, ruleName: null }]} />);
    expect(html).toContain("<b>AGM due</b>");
    expect(html).not.toContain("agm-due");
  });

  it("adds the step when a rule has two in the list, and only then", () => {
    const rule = { ...deadline, ruleName: "Annual general meeting" };
    const html = renderToStaticMarkup(<ServiceNextDeadlines deadlines={[rule, { ...rule, id: "d2", milestoneKey: "file-return" }, { ...deadline, id: "d3", ruleName: "GST return" }]} />);
    expect([...html.matchAll(/<b>(.*?)<\/b>/g)].map((match) => match[1])).toEqual(["Annual general meeting · AGM due", "Annual general meeting · File return", "GST return"]);
    const years = renderToStaticMarkup(<ServiceNextDeadlines deadlines={[rule, { ...rule, id: "d2", dueDay: "2027-12-31" }]} />);
    expect(years).not.toContain(" · ");
  });
});
