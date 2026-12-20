import { describe, expect, it } from "vitest";
import { sanitizeFormHtml } from "./sanitize-form-html";

// The allow-list must keep what Oakcloud's info blocks use and drop everything hostile. Some cases below need the widened
// allow-list (tables, spans, h1, h2, img, rel on links); they pin it.
describe("sanitizeFormHtml: content that must survive", () => {
  it("keeps a table with its cells", () => {
    expect(sanitizeFormHtml("<table><tr><td>Fee</td></tr></table>")).toContain("<table><tr><td>Fee</td></tr></table>");
  });

  it("keeps spans, lists, headings and emphasis", () => {
    const out = sanitizeFormHtml('<h1>Title</h1><h2>Sub</h2><span>x</span><ul><li><strong>a</strong> <em>b</em></li></ul>');
    expect(out).toContain("<h1>Title</h1>");
    expect(out).toContain("<h2>Sub</h2>");
    expect(out).toContain("<span>x</span>");
    expect(out).toContain("<strong>a</strong>");
    expect(out).toContain("<em>b</em>");
    expect(out).toContain("<ul><li>");
  });

  it("keeps an https link and gives it rel with noopener", () => {
    const out = sanitizeFormHtml('<a href="https://example.test/">Visit</a>');
    expect(out).toContain('href="https://example.test/"');
    expect(out).toMatch(/rel="[^"]*noopener/);
  });

  it("keeps an https image", () => {
    expect(sanitizeFormHtml('<img src="https://example.test/a.png" alt="Map">')).toContain('src="https://example.test/a.png"');
  });
});

describe("sanitizeFormHtml: hostile input", () => {
  it("removes script and its contents", () => {
    const out = sanitizeFormHtml("<p>Hi</p><script>alert(1)</script>");
    expect(out).not.toContain("script");
    expect(out).not.toContain("alert");
    expect(out).toContain("Hi");
  });

  it("removes event handlers from an allowed tag", () => {
    const out = sanitizeFormHtml('<p onclick="alert(1)">Hi</p><img src="https://example.test/a.png" onerror="alert(1)">');
    expect(out).not.toContain("onclick");
    expect(out).not.toContain("onerror");
  });

  it("removes style attributes and style elements", () => {
    const out = sanitizeFormHtml('<span style="background:url(javascript:alert(1))">x</span><style>p{}</style>');
    expect(out).not.toContain("style");
    expect(out).not.toContain("javascript");
  });

  it("drops a javascript: link address", () => {
    const out = sanitizeFormHtml('<a href="javascript:alert(1)">Click</a>');
    expect(out).not.toContain("javascript");
    expect(out).toContain("Click");
  });

  it("drops a data: link address", () => {
    expect(sanitizeFormHtml('<a href="data:text/html,<script>x</script>">Click</a>')).not.toContain("data:");
  });

  it("drops an image that is not https (plain http, protocol-relative, data and javascript)", () => {
    for (const src of ["http://example.test/a.png", "//example.test/a.png", "data:image/png;base64,iVBORw0KGgo=", "javascript:alert(1)"]) {
      expect(sanitizeFormHtml(`<img src="${src}" alt="x">`)).not.toContain("<img");
    }
  });

  it("drops an iframe, a form and an object", () => {
    const out = sanitizeFormHtml('<iframe src="https://example.test/"></iframe><form action="/x"><input></form><object data="x"></object>');
    expect(out).not.toContain("<iframe");
    expect(out).not.toContain("<form");
    expect(out).not.toContain("<object");
  });

  it("drops an svg with an embedded script", () => {
    const out = sanitizeFormHtml('<svg><script>alert(1)</script></svg>');
    expect(out).not.toContain("svg");
    expect(out).not.toContain("alert");
  });
});

describe("sanitizeFormHtml: more hostile input", () => {
  it("drops obfuscated javascript: addresses", () => {
    for (const href of ["JaVaScRiPt:alert(1)", "java&#x09;script:alert(1)", "&#106;avascript:alert(1)", " javascript:alert(1)", "vbscript:x"]) {
      const out = sanitizeFormHtml(`<a href="${href}">Go</a>`);
      expect(out.toLowerCase()).not.toContain("script:");
      expect(out).toContain("Go");
    }
  });

  it("replaces a stored rel and target on a link", () => {
    const out = sanitizeFormHtml('<a href="https://example.test/" rel="opener" target="_self">x</a>');
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain('target="_blank"');
    expect(out).not.toContain("opener\"");
  });

  it("drops srcset and keeps the image lazy with no referrer", () => {
    const out = sanitizeFormHtml('<img src="https://example.test/a.png" srcset="http://evil.test/a.png 2x" alt="m">');
    expect(out).not.toContain("srcset");
    expect(out).toContain('loading="lazy"');
    expect(out).toContain('referrerpolicy="no-referrer"');
  });

  it("drops class, id, and style attributes", () => {
    const out = sanitizeFormHtml('<p class="x" id="y" style="color:red">t</p>');
    expect(out).toBe("<p>t</p>");
  });

  it("drops meta, base, link, embed and a noscript payload", () => {
    const out = sanitizeFormHtml(
      '<meta http-equiv="refresh" content="0;url=https://evil.test"><base href="https://evil.test/"><link rel="stylesheet" href="https://evil.test/a.css"><embed src="x"><noscript><p title="</noscript><img src=x onerror=alert(1)>">t</p></noscript>',
    );
    for (const word of ["<meta", "<base", "<link", "<embed", "onerror", "<noscript"]) expect(out).not.toContain(word);
  });

  it("drops a script inside a table cell", () => {
    const out = sanitizeFormHtml("<table><tr><td>Fee<script>alert(1)</script></td></tr></table>");
    expect(out).toContain("Fee");
    expect(out).not.toContain("alert");
  });

  it("keeps cell spans and drops text-box contents", () => {
    expect(sanitizeFormHtml('<table><tr><th scope="col" colspan="2">A</th></tr></table>')).toContain('colspan="2"');
    const out = sanitizeFormHtml("<textarea>secret</textarea><select><option>pick</option></select>");
    expect(out).not.toContain("secret");
    expect(out).not.toContain("pick");
  });

  it("keeps tel and mailto links, drops other schemes", () => {
    expect(sanitizeFormHtml('<a href="mailto:a@example.test">m</a>')).toContain("mailto:");
    expect(sanitizeFormHtml('<a href="tel:+6500000000">t</a>')).toContain("tel:");
    expect(sanitizeFormHtml('<a href="ftp://example.test/">f</a>')).not.toContain("ftp:");
  });
});

