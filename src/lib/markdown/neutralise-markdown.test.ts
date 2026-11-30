import { describe, expect, it } from "vitest";
import { neutraliseMarkdown } from "./neutralise-markdown";

describe("neutraliseMarkdown", () => {
  it("turns raw HTML into entities, script tags included", () => {
    const out = neutraliseMarkdown('<script>alert(1)</script>\n<img src=x onerror=alert(1)>\n<!-- hide the rest -->');
    expect(out).not.toContain("<");
    expect(out).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(out).toContain("&lt;!-- hide the rest --&gt;");
  });

  it("leaves code spans and fenced code as written, and closes a fence left open", () => {
    expect(neutraliseMarkdown("use `<b>x</b>` here, not <b>this</b>")).toBe("use `<b>x</b>` here, not &lt;b&gt;this&lt;/b&gt;");
    expect(neutraliseMarkdown("```html\n<div>a</div>\n```\n<div>b</div>")).toBe("```html\n<div>a</div>\n```\n&lt;div&gt;b&lt;/div&gt;");
    expect(neutraliseMarkdown("```\n<div>open")).toBe("```\n<div>open\n```");
  });

  it("keeps a quote marker at the start of a line", () => {
    expect(neutraliseMarkdown("> quoted <b>x</b>\n> > deeper a -> b")).toBe("> quoted &lt;b&gt;x&lt;/b&gt;\n> > deeper a -&gt; b");
  });

  it("keeps http, https and mailto links and drops any other address, keeping the label", () => {
    const out = neutraliseMarkdown(
      "[ok](https://score.example.test/a) [mail](mailto:ops@example.test) [bad](javascript:alert(1)) [data](data:text/html,x) [rel](/setup) [tab](java\tscript:x)",
    );
    expect(out).toContain("[ok](https://score.example.test/a)");
    expect(out).toContain("[mail](mailto:ops@example.test)");
    expect(out).toContain(" bad ");
    expect(out).toContain(" data ");
    expect(out).toContain(" rel ");
    expect(out).not.toMatch(/javascript|data:|\]\(\/setup/i);
  });

  it("turns images, remote ones included, into their alt text", () => {
    expect(neutraliseMarkdown("![a chart](https://tracker.example.test/pixel.png) and ![](data:image/png;base64,AA) and ![ref alt][1]")).toBe("a chart and  and ref alt");
  });

  it("drops a reference definition with a refused address and keeps a good one", () => {
    const out = neutraliseMarkdown("[x][1]\n\n[1]: javascript:alert(1)\n[2]: https://score.example.test/");
    expect(out).not.toContain("javascript");
    expect(out).toContain("[2]: https://score.example.test/");
  });

  it("handles a link inside an image label and plain text without change", () => {
    expect(neutraliseMarkdown("![[x](javascript:a)](https://e.example.test/i.png)")).toBe("x");
    expect(neutraliseMarkdown("## Heading\n\n| a | b |\n|---|---|\n| 1 | 2 |")).toBe("## Heading\n\n| a | b |\n|---|---|\n| 1 | 2 |");
  });
});
