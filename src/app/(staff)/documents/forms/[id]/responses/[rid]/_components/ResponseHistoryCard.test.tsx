import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResponseHistoryCard } from "./ResponseHistoryCard";

describe("ResponseHistoryCard", () => {
  it("lists entries with who and when as list rows, not bullets", () => {
    const html = renderToStaticMarkup(<ResponseHistoryCard entries={[{ at: new Date("2026-12-01T02:30:00Z"), who: "Mei Ling Tan", summary: "Marked reviewed" }]} />);
    expect(html).toContain("Marked reviewed");
    expect(html).toContain("Mei Ling Tan");
    expect(html).toContain("1 Dec 2026");
    expect(html).not.toContain("<ul");
    expect(html).not.toContain("<li");
  });
  it("says so when there is nothing yet", () => {
    const html = renderToStaticMarkup(<ResponseHistoryCard entries={[]} />);
    expect(html).toContain("Nothing yet.");
    expect(html).toContain('class="mut"');
  });
  it("says when older entries were left out", () => {
    const entries = [{ at: new Date("2026-12-01T02:30:00Z"), who: "Mei Ling Tan", summary: "Marked reviewed" }];
    expect(renderToStaticMarkup(<ResponseHistoryCard entries={entries} cut />)).toContain("Showing the latest 1 entries");
    expect(renderToStaticMarkup(<ResponseHistoryCard entries={entries} />)).not.toContain("Showing the latest");
  });
});
