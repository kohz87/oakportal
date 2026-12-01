import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ScoreFab } from "./ScoreFab";

describe("ScoreFab", () => {
  it("is a plain Ask Score button where Score is connected", () => {
    const html = renderToStaticMarkup(<ScoreFab onOpen={() => undefined} connected />);
    expect(html).toContain('class="sfab"');
    expect(html).toContain('aria-label="Ask Score"');
    expect(html).not.toContain("not connected");
  });
  it("says it is not connected, and looks dimmed, where Score is not connected", () => {
    const html = renderToStaticMarkup(<ScoreFab onOpen={() => undefined} connected={false} />);
    expect(html).toContain('class="sfab off"');
    expect(html).toContain("Ask Score (not connected)");
    expect(html).toContain("Score is not connected in this workspace");
  });
});
