import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const pdf = vi.hoisted(() => ({ headers: [] as string[] }));
vi.mock("puppeteer-core", () => ({
  default: {
    launch: async () => ({
      newPage: async () => ({
        setDefaultTimeout: vi.fn(), setDefaultNavigationTimeout: vi.fn(), setJavaScriptEnabled: vi.fn(), setRequestInterception: vi.fn(), on: vi.fn(), setContent: vi.fn(),
        viewport: () => null, setViewport: vi.fn(), evaluate: vi.fn(),
        pdf: async (options: { headerTemplate: string; footerTemplate: string }) => {
          pdf.headers.push(options.headerTemplate, options.footerTemplate);
          return new Uint8Array();
        },
      }),
      close: vi.fn(),
    }),
  },
}));
vi.mock("@/lib/pdf/read-sign-anchors", () => ({ readSignAnchors: async (bytes: Uint8Array) => ({ bytes, anchors: [] }) }));
vi.mock("./load-letterhead", () => ({ loadLetterhead: async () => ({ pageMargins: { top: 25, right: 18, bottom: 25, left: 22 } }) }));
vi.mock("./load-letterhead-chrome", () => ({ loadLetterheadChrome: async () => ({ header: "ZZ Head", footer: "ZZ Foot" }) }));
vi.mock("./load-page-size", () => ({ loadPageSize: async () => "A4" }));

import { printDocumentPdf } from "./print-document-pdf";

describe("printDocumentPdf", () => {
  beforeEach(() => {
    vi.stubEnv("ENCRYPTION_KEY", "cd".repeat(32));
    pdf.headers.length = 0;
  });
  afterEach(() => void vi.unstubAllEnvs());
  const print = async (pageSize: "A4" | null) => {
    await printDocumentPdf({} as Ctx, { templateId: null, pageSize, useLetterhead: true }, "<p>ZZ</p>");
    return pdf.headers;
  };

  // Regression: the letterhead of a document made long ago moved when it was printed again.
  it("keeps the letterhead of a document from before page sizes were kept just as it was printed then", async () => {
    const old = (words: string) => '<div style="width:100%;font-size:9px;padding:0 20px;color:#333">' + words + "</div>";
    expect(await print(null)).toEqual([old("ZZ Head"), old("ZZ Foot")]);
  });

  it("puts it in line with the text on a document made since", async () => {
    for (const band of await print("A4")) expect(band).toContain("padding:0 18mm 0 22mm");
  });
});
