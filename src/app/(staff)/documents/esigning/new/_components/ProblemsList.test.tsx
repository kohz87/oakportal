import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProblemsList } from "./ProblemsList";

const WARNING = 'Name "김민준": these characters cannot be printed';

describe("ProblemsList warnings", () => {
  it("shows a warning in place of Ready to send, without turning it into a problem", () => {
    const html = renderToStaticMarkup(<ProblemsList problems={[]} checked warnings={[WARNING]} />);
    expect(html).not.toContain("Ready to send");
    expect(html).toContain("It can go, but look at what is below first.");
    expect(html).toContain("Check before sending");
    expect(html).toContain("김민준");
    expect(html).not.toContain("Fix before sending");
  });

  it("shows no warning card when there is nothing to warn about", () => {
    const html = renderToStaticMarkup(<ProblemsList problems={[]} checked />);
    expect(html).not.toContain("Check before sending");
    expect(html).toMatch(/esg-green[^>]*>Ready to send\./);
  });

  it("makes a problem with a place to fix it a button, and leaves the others as text", () => {
    const problems = [
      { code: "SIGNATURE_MISSING", message: "Mei Ling needs a signature field.", recipientId: "r1" },
      { code: "NOT_DRAFT", message: "This envelope is not a draft." },
    ];
    const html = renderToStaticMarkup(<ProblemsList problems={problems} checked onFix={() => {}} />);
    expect(html).toMatch(/<button[^>]*><span>Mei Ling needs a signature field\.<\/span><b>Fix<\/b><\/button>/);
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain("This envelope is not a draft.");
  });

  it("shows overlapping fields in place of Ready to send, without blocking it", () => {
    const html = renderToStaticMarkup(<ProblemsList problems={[]} checked overlaps={[{ documentIndex: 0, page: 2, message: "Lease, page 2: some fields overlap." }]} />);
    expect(html).not.toContain("Ready to send");
    expect(html).toContain("Lease, page 2: some fields overlap.");
    expect(html).toContain("You can still send");
  });
});
