import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { pdfWorkerUrl } from "./pdf-worker-url";

describe("pdfWorkerUrl", () => {
  it("points at the real pdf.js worker file, so uploaded PDFs can be read under Next", () => {
    const url = pdfWorkerUrl();
    expect(url.startsWith("file://")).toBe(true);
    expect(existsSync(fileURLToPath(url))).toBe(true);
  });
});
