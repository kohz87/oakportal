import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { neutraliseMarkdown } from "./neutralise-markdown";
import { safeMarkdownUrl } from "./safe-markdown-url";

// Regression properties for Ask Score answers: a link target must never be a script address (even with tabs or newlines hidden in the
// scheme) or a slashless "https:" address, raw angle brackets never reach a viewer, and an open code fence cannot swallow what follows.
const hostName = fc.stringMatching(/^[a-z][a-z0-9]{0,10}\.[a-z]{2,4}$/);
const hidden = fc.constantFrom("\t", "\n", "\r", " ", "\x00", "\x0b");

describe("safeMarkdownUrl", () => {
  it("only ever returns an http, https or mailto address with no spaces or control characters", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 40 }), (text) => {
        const url = safeMarkdownUrl(text);
        if (url === null) return;
        expect(url).toMatch(/^(https?:\/\/|mailto:)/);
        expect(url).not.toMatch(/[\s\x00-\x1f]/);
      }),
      { numRuns: 500 },
    );
  });
  it("refuses script-like schemes even with whitespace hidden inside the scheme", () => {
    fc.assert(
      fc.property(fc.constantFrom("javascript", "data", "vbscript", "JaVaScRiPt"), fc.nat({ max: 9 }), hidden, (scheme, cut, ws) => {
        const at = Math.min(cut, scheme.length);
        expect(safeMarkdownUrl(scheme.slice(0, at) + ws + scheme.slice(at) + ":alert(1)")).toBeNull();
        expect(safeMarkdownUrl(scheme + ":alert(1)")).toBeNull();
      }),
      { numRuns: 120 },
    );
  });
  it("refuses 'https:host' without the two slashes, which a browser reads as a path on this site", () => {
    fc.assert(
      fc.property(hostName, fc.constantFrom("http", "https", "HTTPS"), (host, scheme) => {
        expect(safeMarkdownUrl(scheme + ":" + host)).toBeNull();
        expect(safeMarkdownUrl(scheme + ":/" + host)).toBeNull();
        expect(safeMarkdownUrl(scheme + "://" + host + "/p")).not.toBeNull();
      }),
      { numRuns: 100 },
    );
  });
});

describe("neutraliseMarkdown (the answer written to a .md file)", () => {
  it("never leaves a script address as a link target, and never lets a raw tag through", () => {
    fc.assert(
      fc.property(fc.constantFrom("javascript", "data", "vbscript"), fc.stringMatching(/^[a-z ]{1,8}$/), (scheme, label) => {
        const out = neutraliseMarkdown("see [" + label + "](" + scheme + ":alert(1)) and <script>x</script>\n[ref]: " + scheme + ":evil");
        expect(out).not.toMatch(/\]\(\s*(javascript|data|vbscript):/i);
        expect(out).not.toMatch(/^\[ref\]:/m);
        expect(out).not.toContain("<script>");
      }),
      { numRuns: 60 },
    );
  });
  it("closes a code fence left open, so it cannot swallow the next entry", () => {
    fc.assert(
      fc.property(fc.constantFrom("```", "~~~", "````"), fc.stringMatching(/^[a-z ]{0,10}$/), (fence, body) => {
        const out = neutraliseMarkdown("intro\n" + fence + "js\n" + body);
        expect(out.split("\n").at(-1)).toBe(fence);
      }),
      { numRuns: 60 },
    );
  });
});
