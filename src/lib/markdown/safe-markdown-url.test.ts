import { describe, expect, it } from "vitest";
import { safeMarkdownUrl } from "./safe-markdown-url";

describe("safeMarkdownUrl", () => {
  it("allows http, https and mailto, in any letter case, and returns the parsed address", () => {
    expect(safeMarkdownUrl("https://example.test/a?b=1")).toBe("https://example.test/a?b=1");
    expect(safeMarkdownUrl("http://example.test")).toBe("http://example.test/");
    expect(safeMarkdownUrl("HTTPS://ok")).toBe("https://ok/");
    expect(safeMarkdownUrl("HTTPS://EXAMPLE.TEST")).toBe("https://example.test/");
    expect(safeMarkdownUrl("mailto:ops@example.test")).toBe("mailto:ops@example.test");
    expect(safeMarkdownUrl("  https://example.test  ")).toBe("https://example.test/");
    // Surrounding whitespace (NBSP too) is trimmed; the result is the clean address.
    expect(safeMarkdownUrl("\u{a0}https://ok")).toBe("https://ok/");
  });

  it("refuses script, data and other schemes, however they are spelt", () => {
    for (const bad of [
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      " javascript:alert(1)",
      "java\tscript:alert(1)",
      "java\nscript:alert(1)",
      "data:text/html;base64,PHNjcmlwdD4=",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "ftp://example.test",
      "//example.test/x",
      "/relative/path",
      "example.test",
      "",
      "https://exa mple.test",
      "https://example.test/\x01",
    ]) {
      expect(safeMarkdownUrl(bad), JSON.stringify(bad)).toBeNull();
    }
  });

  it("refuses http and https without // right after the scheme, which a browser reads as a path on this site", () => {
    for (const bad of ["https:../x", "https:/x", "https:foo/bar", "http:x", "https:../../setup/backup/ID/download", "http:\\\\evil.test", "https:\\\\evil.test", "https:"]) {
      expect(safeMarkdownUrl(bad), JSON.stringify(bad)).toBeNull();
    }
  });

  it("refuses whitespace and control characters hidden in or around the scheme and the address", () => {
    for (const bad of [
      "\u{200b}https://ok",
      "ht\ttps://ok",
      "https:\t//ok",
      "https:/\n/ok",
      "https://\rok",
      "https://ok\x00",
      "https://ok/\x7f",
      "\x01https://ok",
      "https://ok /x",
      "mailto:a@b.test c",
    ]) {
      expect(safeMarkdownUrl(bad), JSON.stringify(bad)).toBeNull();
    }
  });
});
