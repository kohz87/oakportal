import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = (name: string) => readFileSync(join(__dirname, name), "utf8");

// The plain-CSS rule that keeps a document's name from looking like the small grey line under it.
describe("envelope page layout", () => {
  it("gives a file name the title size and colour inside a list row, where .li .a span is small and muted", () => {
    expect(css("data.css")).toContain(".li .a span{font-size:13px;color:var(--muted)");
    expect(css("esigning-envelope.css")).toContain(".li .a span.esg-file-name { font-size: 14.5px; color: var(--ink); }");
  });

  it("stands a Back button off the title, in the shared page head", () => {
    expect(css("layout.css")).toContain(".head .crumb:has(.btn){overflow:visible;margin-bottom:6px}");
  });
});
