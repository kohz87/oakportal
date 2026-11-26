import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chromePath } from "./chrome-path";
import { htmlToPdf } from "./html-to-pdf";

// Smoke test: needs a Chromium binary (OAK_CHROME or the default path). Skipped when it is not there.
const hasChrome = existsSync(chromePath());

describe("htmlToPdf", () => {
  it.runIf(hasChrome)("renders a PDF that starts with the PDF header", async () => {
    const bytes = await htmlToPdf({
      html: "<!doctype html><html><body><p>Smoke test</p></body></html>",
      pageSize: "A4",
      margins: { top: 25, right: 20, bottom: 25, left: 20 },
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  }, 120000);
});
