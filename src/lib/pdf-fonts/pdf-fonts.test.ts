import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildCertificatePdf } from "@/server/esigning/public/build-certificate-pdf";
import { stampSignedPdf } from "@/server/esigning/public/stamp-signed-pdf";
import type { FontReport } from "./types";

async function pageText(bytes: Uint8Array): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, verbosity: 0 }).promise;
  let out = "";
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    out += content.items.map((i) => ("str" in i ? i.str : "")).join("") + "\n";
  }
  return out;
}

async function blank(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.addPage([600, 800]);
  return pdf.save();
}

const box = { pageNumber: 1, widthPercent: 0.6, heightPercent: 0.05, xPercent: 0.1 };
const QUOTE = String.fromCharCode(0x2019);
const DASH = String.fromCharCode(0x2013);

describe("signed PDF text beyond Latin-1", () => {
  it("stamps Chinese, curly quotes and Tamil and reads them back", async () => {
    const names = ["陈伟明", "O" + QUOTE + "Brien " + DASH + " Ltd", "அருண் குமார்"];
    const report: FontReport = { unsupported: new Set() };
    const out = await stampSignedPdf(
      await blank(),
      names.map((text, i) => ({ ...box, yPercent: 0.1 + i * 0.1, kind: "text" as const, text })),
      report,
    );
    const text = await pageText(out);
    expect(text).toContain("陈伟明");
    expect(text).toContain("O" + QUOTE + "Brien " + DASH + " Ltd");
    expect(text.replace(/\s/g, "")).toContain("அருண்குமார்");
    expect(report.unsupported.size).toBe(0);
  }, 60000);

  it("reports a character no font covers and prints a question mark", async () => {
    const report: FontReport = { unsupported: new Set() };
    const out = await stampSignedPdf(await blank(), [{ ...box, yPercent: 0.1, kind: "text", text: "Ann " + String.fromCodePoint(0x1f600) }], report);
    expect([...report.unsupported]).toEqual([String.fromCodePoint(0x1f600)]);
    expect(await pageText(out)).toContain("Ann ?");
  }, 60000);

  it("prints the same names on the certificate", async () => {
    const out = await buildCertificatePdf({
      title: "Deed " + DASH + " Kopi Lane Holdings",
      certificateId: "CERT-1",
      completedAt: new Date("2026-01-02T03:04:05Z"),
      companyName: "Harbourline Logistics",
      documents: [],
      signers: [{ name: "陈伟明", role: null, email: null, type: "SIGNER", accessLabel: "Link", viewedAt: null, consentedAt: null, signedAt: null, ip: null, userAgent: null }],
      events: [],
    });
    const text = await pageText(out);
    expect(text).toContain("陈伟明");
    expect(text).toContain("Deed " + DASH + " Kopi Lane Holdings");
  }, 60000);
});
