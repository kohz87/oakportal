import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProblemsList } from "./ProblemsList";

const WARNING = 'Name "김민준": these characters cannot be printed';

describe("ProblemsList warnings", () => {
  it("shows a warning beside Ready to send, without turning it into a problem", () => {
    const html = renderToStaticMarkup(<ProblemsList problems={[]} checked warnings={[WARNING]} />);
    expect(html).toContain("Ready to send");
    expect(html).toContain("Check before sending");
    expect(html).toContain("김민준");
    expect(html).not.toContain("Fix before sending");
  });

  it("shows no warning card when there is nothing to warn about", () => {
    expect(renderToStaticMarkup(<ProblemsList problems={[]} checked />)).not.toContain("Check before sending");
  });
});
