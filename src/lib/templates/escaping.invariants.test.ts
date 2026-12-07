import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { escapeCsvCell } from "@/server/audit-log/escape-csv-cell";
import { buildCsv } from "@/server/csv-export/build-csv";
import { csvFileName } from "@/server/csv-export/csv-file-name";
import { slugify } from "@/server/forms/slugify";
import { toFieldKey } from "@/server/forms/to-field-key";
import { contentDisposition } from "@/lib/http/content-disposition";
import { safeMarkdownUrl } from "@/lib/markdown/safe-markdown-url";
import { escapeHtml } from "./escape-html";
import { safeHref } from "./safe-href";
import { sanitizeTemplateHtml } from "./sanitize-template-html";

// Whatever a person types must come out inert: no markup in HTML, no formula in a spreadsheet, no odd character in a header or a file name.
const unescape = (s: string) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");
const wild = fc.string({ maxLength: 40, unit: fc.constantFrom("a", "Z", "0", " ", "<", ">", "&", '"', "'", "=", "+", "-", "@", "\t", "\r", "\n", ",", "/", "\\", ".", "%", ";", "é", "☃") });

describe("escapeHtml", () => {
  it("leaves no raw angle bracket, quote or lone ampersand, and decodes back to the original", () => {
    fc.assert(
      fc.property(wild, (v) => {
        const out = escapeHtml(v);
        expect(/[<>"']/.test(out)).toBe(false);
        expect(/&(?!(amp|lt|gt|quot|#39);)/.test(out)).toBe(false);
        expect(unescape(out)).toBe(v);
      }),
      { numRuns: 400 },
    );
  });

  it("is injective: two different texts never print the same", () => {
    fc.assert(fc.property(wild, wild, (a, b) => {
      if (a !== b) expect(escapeHtml(a)).not.toBe(escapeHtml(b));
    }), { numRuns: 300 });
  });
});

describe("links", () => {
  const hrefs = fc.oneof(
    wild,
    fc.constantFrom("javascript:alert(1)", " javascript:alert(1)", "HTTPS://example.test/a", "https://example.test/a?b=1&c=2", "mailto:a@example.test", "data:text/html,x", "//example.test", "https:example.test", "https://a.test/\"onmouseover=1", "java\tscript:alert(1)"),
    fc.tuple(fc.constantFrom("http://", "https://", "mailto:"), wild).map(([a, b]) => a + b),
  );

  it("safeHref only ever returns an http, https or mailto address with no quote, angle bracket or space", () => {
    fc.assert(
      fc.property(hrefs, (h) => {
        const out = safeHref(h);
        if (out === null) return;
        expect(/^(https?:\/\/|mailto:)/i.test(out)).toBe(true);
        expect(/[\s"'<>]/.test(out)).toBe(false);
      }),
      { numRuns: 400 },
    );
  });

  it("safeMarkdownUrl only ever returns an http, https or mailto address that the URL parser agrees with", () => {
    fc.assert(
      fc.property(hrefs, (h) => {
        const out = safeMarkdownUrl(h);
        if (out === null) return;
        expect(["http:", "https:", "mailto:"]).toContain(new URL(out).protocol);
        expect(safeMarkdownUrl(out)).toBe(out);
      }),
      { numRuns: 400 },
    );
  });
});

describe("sanitizeTemplateHtml", () => {
  const pieces = ["<p>", "</p>", "<script>alert(1)</script>", "<img src=x onerror=alert(1)>", '<a href="javascript:alert(1)">x</a>', '<a href="https://example.test">x</a>', '<img src="data:image/png;base64,AAAA">', '<div style="color:#fff;background:url(x)">', "</div>", "<b>", "</b>", "text", "&lt;", "<iframe src=x>", '<span onclick="x()">', "</span>", "<style>p{}</style>", "<"];
  const html = fc.array(fc.constantFrom(...pieces), { maxLength: 8 }).map((a) => a.join(""));

  it("removes scripts, event handlers, frames, styles and script links from anything", () => {
    fc.assert(
      fc.property(html, (h) => {
        const out = sanitizeTemplateHtml(h);
        expect(/<script|<iframe|<style|\son\w+\s*=|javascript:|url\(/i.test(out)).toBe(false);
      }),
      { numRuns: 400 },
    );
  });

  it("cleaning the cleaned text again is still safe, and a third pass changes nothing more than the second", () => {
    fc.assert(
      fc.property(html, (h) => {
        const twice = sanitizeTemplateHtml(sanitizeTemplateHtml(h));
        expect(/<script|<iframe|<style|\son\w+\s*=|javascript:|url\(/i.test(twice)).toBe(false);
        expect(sanitizeTemplateHtml(twice)).toBe(twice);
      }),
      { numRuns: 400 },
    );
  });

  it("is not idempotent for badly nested markup (counterexample, open): the first pass keeps a paragraph inside a paragraph and the second splits it", () => {
    // Both results are safe. sanitize-html keeps the author's nesting on the first pass and the parser splits it on the next.
    const once = sanitizeTemplateHtml("<p><iframe src=x><p>");
    expect(once).toBe("<p><p></p></p>");
    expect(sanitizeTemplateHtml(once)).toBe("<p></p><p></p><p></p>");
  });
});

describe("spreadsheet cells", () => {
  const unquote = (cell: string) => cell.slice(1, -1).replace(/""/g, '"');

  it("a cell is always one quoted value, and no cell can open as a formula", () => {
    fc.assert(
      fc.property(wild, (v) => {
        const cell = escapeCsvCell(v);
        expect(cell.startsWith('"') && cell.endsWith('"') && cell.length >= 2).toBe(true);
        expect(/^[=+\-@\t\r]/.test(unquote(cell))).toBe(false);
        // Only an apostrophe may have been added in front.
        const inner = unquote(cell);
        expect(inner === v || inner === "'" + v).toBe(true);
      }),
      { numRuns: 500 },
    );
  });

  it("a whole file has one line per row, whatever the cells hold", () => {
    fc.assert(
      fc.property(fc.array(fc.array(wild, { minLength: 3, maxLength: 3 }), { maxLength: 6 }), (rows) => {
        const csv = buildCsv(["a", "b", "c"], rows);
        expect(csv.endsWith("\r\n")).toBe(true);
        // Reading the file with a strict CSV rule (a quote inside a quoted cell is doubled) gives back the row count.
        let records = 0;
        let inQuote = false;
        for (let i = 0; i < csv.length; i += 1) {
          const ch = csv[i];
          if (ch === '"') {
            if (inQuote && csv[i + 1] === '"') i += 1;
            else inQuote = !inQuote;
          } else if (!inQuote && ch === "\r" && csv[i + 1] === "\n") records += 1;
        }
        expect(inQuote).toBe(false);
        expect(records).toBe(rows.length + 1);
      }),
      { numRuns: 300 },
    );
  });
});

describe("file names and headers", () => {
  const nameArb = fc.oneof(wild, fc.string({ maxLength: 20, unit: "grapheme" }), fc.constantFrom("a\r\nSet-Cookie: x=1", 'a"; filename="b', "../../etc/passwd", ""));

  it("a download header never holds a control character, a bare quote or a line break", () => {
    fc.assert(
      fc.property(nameArb, fc.constantFrom("inline" as const, "attachment" as const), (name, kind) => {
        const header = contentDisposition(kind, name);
        expect(/[\x00-\x1f\x7f]/.test(header)).toBe(false);
        const plain = /filename="([^"]*)"/.exec(header);
        expect(plain).not.toBeNull();
        expect(/^[\x20-\x7e]+$/.test(plain![1]!)).toBe(true);
        expect(/[^;]*; filename="[^"]*"; filename\*=UTF-8''[A-Za-z0-9%._~!-]*$/.test(header)).toBe(true);
      }),
      { numRuns: 400 },
    );
  });

  it("the UTF-8 name decodes back to the file name", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 30, unit: "grapheme" }), (name) => {
        const encoded = /filename\*=UTF-8''(.*)$/.exec(contentDisposition("attachment", name))![1]!;
        expect(decodeURIComponent(encoded)).toBe(name);
      }),
      { numRuns: 300 },
    );
  });

  it("a lone surrogate (half an emoji) in a file name does not make the header throw", () => {
    // Counterexample found: encodeURIComponent threw a URIError for a name with a lone surrogate.
    const lone = "a" + String.fromCharCode(0xd83d) + "b.pdf";
    expect(() => contentDisposition("attachment", lone)).not.toThrow();
    expect(decodeURIComponent(/filename\*=UTF-8''(.*)$/.exec(contentDisposition("attachment", lone))![1]!)).toBe("a" + String.fromCharCode(0xfffd) + "b.pdf");
  });

  it("a CSV download name has only lower-case letters, digits and dashes before .csv, whatever the part says", () => {
    fc.assert(
      fc.property(nameArb, (part) => {
        const name = csvFileName("audit", part, new Date("2026-12-07T00:00:00Z"));
        expect(/^audit(-[a-z0-9]+)*-2026-12-07\.csv$/.test(name)).toBe(true);
        expect(name.length).toBeLessThanOrEqual("audit-".length + 40 + "-2026-12-07.csv".length);
      }),
      { numRuns: 300 },
    );
  });

  it("slugs and field keys are short, made of safe characters, never empty and unchanged when made again", () => {
    fc.assert(
      fc.property(nameArb, (v) => {
        const slug = slugify(v);
        expect(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug.length <= 60).toBe(true);
        expect(slugify(slug)).toBe(slug);
        const key = toFieldKey(v);
        expect(/^[a-z0-9]+(_[a-z0-9]+)*$/.test(key) && key.length <= 48).toBe(true);
        expect(toFieldKey(key)).toBe(key);
      }),
      { numRuns: 400 },
    );
  });
});
