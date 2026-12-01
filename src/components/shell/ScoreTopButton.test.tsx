import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ScoreTopButton } from "./ScoreTopButton";

describe("ScoreTopButton", () => {
  it("is the Ask Score button of the top bar where Score is connected", () => {
    const html = renderToStaticMarkup(<ScoreTopButton connected />);
    expect(html).toContain('class="iconbtn top-score"');
    expect(html).toContain('aria-label="Ask Score"');
    expect(html).not.toContain("not connected");
  });
  it("says it is not connected, and looks dimmed, where Score is not connected", () => {
    const html = renderToStaticMarkup(<ScoreTopButton connected={false} />);
    expect(html).toContain('class="iconbtn top-score off"');
    expect(html).toContain('aria-label="Ask Score, not connected"');
  });
});
