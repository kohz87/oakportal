import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ScoreMarkdown } from "./ScoreMarkdown";

describe("ScoreMarkdown", () => {
  it("draws a Score answer with a table as a table, with the amount column right-aligned", () => {
    const html = renderToStaticMarkup(
      <ScoreMarkdown text={"Outstanding invoices:\n\n| Company | Outstanding | Due |\n|---|---:|---|\n| Kopi Lane Holdings | S$1,200 | 15 Dec |\n\n**Total: S$1,200**"} />,
    );
    expect(html).toContain('<table class="md-table">');
    expect(html).toContain("<th>Company</th>");
    expect(html).toContain('<th class="md-right">Outstanding</th>');
    expect(html).toContain('<td class="md-right md-num">S$1,200</td>');
    expect(html).toContain("<td>Kopi Lane Holdings</td>");
    expect(html).toContain("<p>Outstanding invoices:</p>");
    expect(html).toContain("<strong>Total: S$1,200</strong>");
  });

  it("draws lists, nested lists, headings, quotes, rules and code with plain elements", () => {
    const html = renderToStaticMarkup(<ScoreMarkdown text={"# Title\n#### Small\n1. one\n   - inner\n2. two\n\n> quote\n\n---\n\n```\na <b> & c\n```\n`code` and *it*"} />);
    expect(html).toContain('<h3 class="md-h md-h1">Title</h3>');
    expect(html).toContain('<h6 class="md-h md-h4">Small</h6>');
    expect(html).not.toContain("<h1");
    expect(html).toContain("<ol start=\"1\"><li>one<ul><li>inner</li></ul></li><li>two</li></ol>");
    expect(html).toContain("<blockquote><p>quote</p></blockquote>");
    expect(html).toContain("<hr/>");
    expect(html).toContain("<pre><code>a &lt;b&gt; &amp; c</code></pre>");
    expect(html).toContain("<code>code</code>");
    expect(html).toContain("<em>it</em>");
  });

  it("opens http and mailto links in a new tab with noopener noreferrer nofollow", () => {
    const html = renderToStaticMarkup(<ScoreMarkdown text="[Score](https://score.example.test/a) and [mail](mailto:ops@example.test)" />);
    expect(html).toContain('<a href="https://score.example.test/a" target="_blank" rel="noopener noreferrer nofollow">Score</a>');
    expect(html).toContain('<a href="mailto:ops@example.test" target="_blank" rel="noopener noreferrer nofollow">mail</a>');
  });

  it("refuses javascript:, data: and vbscript: links and shows them as text", () => {
    const html = renderToStaticMarkup(<ScoreMarkdown text="[a](javascript:alert(1)) [b](data:text/html,x) [c](vbscript:x) [d](JaVaScRiPt:y)" />);
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("href=");
    expect(html).toContain("[a](javascript:alert(1))");
  });

  it("keeps HTML and script strings as visible text", () => {
    const html = renderToStaticMarkup(<ScoreMarkdown text={'<script>alert(1)</script>\n\n| <img src=x onerror=alert(1)> | b |\n|---|---|\n| <b>x</b> | y |'} />);
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt;");
  });

  it("puts no inline styles or scroll boxes on tables and code", () => {
    const html = renderToStaticMarkup(<ScoreMarkdown text={"| a | b |\n|:-:|--:|\n| 1 | 2 |\n\n```\nx\n```"} />);
    expect(html).not.toContain("style=");
    expect(html).toContain('class="md-center"');
  });

  it("draws a table of more than five columns as stacked rows: Header: value lines, header bold, no table", () => {
    const md = "| Company | Outstanding | Due | Status | Owner | Amount |\n|---|---:|---|---|---|---:|\n| Kopi Lane | S$1,200.00 | 15 Dec | Overdue | Mei | S$3,400.50 |\n| Tiong Bahru Bakes | S$860.00 | 22 Dec | Sent | Ravi | S$860.00 |";
    const html = renderToStaticMarkup(<ScoreMarkdown text={md} />);
    expect(html).not.toContain("<table");
    expect(html).toContain('<div class="md-stack">');
    expect(html.match(/class="md-rec"/g)).toHaveLength(2);
    expect(html).toContain("<div><strong>Outstanding</strong>: S$1,200.00</div>");
    expect(html).toContain("<div><strong>Company</strong>: Tiong Bahru Bakes</div>");
  });

  it("draws a wide table stacked inside a quote too, and keeps five short columns as a table", () => {
    const wide = "> | a | b | c | d | e | f |\n> |---|---|---|---|---|---|\n> | 1 | 2 | 3 | 4 | 5 | 6 |";
    const quoted = renderToStaticMarkup(<ScoreMarkdown text={wide} />);
    expect(quoted).toContain("<blockquote><div class=\"md-stack\">");
    expect(quoted).not.toContain("<table");
    const five = renderToStaticMarkup(<ScoreMarkdown text={"| a | b | c | d | e |\n|---|---|---|---|---|\n| 1 | 2 | 3 | 4 | 5 |"} />);
    expect(five).toContain('<table class="md-table">');
  });

  it("marks short numbers so the table keeps them on one line, and no other cell", () => {
    const html = renderToStaticMarkup(<ScoreMarkdown text={"| Company | Amount |\n|---|---|\n| Kopi Lane | S$1,200.00 |\n| Notes | 12 clients waiting on the filing |"} />);
    expect(html).toContain('<td class="md-num">S$1,200.00</td>');
    expect(html).toContain("<td>Kopi Lane</td>");
    expect(html).toContain("<td>12 clients waiting on the filing</td>");
  });

  it("keeps a table with a very long word as stacked rows, so no column has to break it", () => {
    const html = renderToStaticMarkup(<ScoreMarkdown text={"| a | b |\n|---|---|\n| " + "x".repeat(60) + " | 2 |"} />);
    expect(html).toContain("md-stack");
  });
});
