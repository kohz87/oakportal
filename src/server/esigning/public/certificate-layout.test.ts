import { describe, expect, it } from "vitest";
import type { FontReport } from "@/lib/pdf-fonts";
import type { CertificateInput } from "./build-certificate-pdf";
import { buildCertificatePdf } from "./build-certificate-pdf";

// Made-up sample: 10 signers and 10 documents, 120 audit events, every value long, so the layout is tested at its limits.
const at = Date.UTC(2026, 11, 1, 2, 0);
const hash = (n: number, c: string) => (n.toString(16).padStart(2, "0") + c).repeat(32).slice(0, 64);
const SIGNER_NAMES = Array.from({ length: 10 }, (_, i) => "ZZ UX TEST Signer " + String(i + 1).padStart(2, "0"));
const DOCUMENT_NAMES = Array.from({ length: 10 }, (_, i) => "Document " + String(i + 1).padStart(2, "0") + " - services agreement.pdf");

function fixture(overrides: Partial<CertificateInput> = {}): CertificateInput {
  return {
    title: "ZZ UX TEST layout envelope",
    certificateId: "CERT-SAMPLE",
    completedAt: new Date(at + 3600000),
    companyName: "ZZ UX TEST Holdings Pte Ltd",
    firmName: "ZZ UX TEST Firm",
    documents: DOCUMENT_NAMES.map((fileName, i) => ({
      fileName,
      pageCount: 3,
      originalSha256: hash(i + 1, "a"),
      signedSha256: hash(i + 1, "b"),
    })),
    signers: SIGNER_NAMES.map((name, i) => ({
      name,
      role: null,
      email: "signer" + String(i + 1).padStart(2, "0") + "@example.test",
      type: "SIGNER",
      accessLabel: "Email link",
      viewedAt: new Date(at + i * 60000),
      consentedAt: new Date(at + i * 60000 + 1000),
      signedAt: new Date(at + i * 60000 + 2000),
      consentIp: "203.0.113." + (i + 1),
      consentUserAgent: "ZZ UX TEST browser " + String(i + 1) + " " + "consent ".repeat(12),
      ip: "203.0.113." + (i + 1),
      userAgent: "ZZ UX TEST browser " + String(i + 1) + " " + "build ".repeat(20),
    })),
    events: Array.from({ length: 120 }, (_, i) => ({
      at: new Date(at + i * 30000),
      label: ["Viewed", "Signed", "Reminder sent"][i % 3]!,
      who: SIGNER_NAMES[i % 10]!,
      ip: i % 3 === 1 ? "203.0.113." + ((i % 10) + 1) : null,
    })),
    verifyUrl: "https://sign.example.test/verify/CERT-SAMPLE",
    ...overrides,
  };
}

interface Item {
  x: number;
  y: number;
  width: number;
  str: string;
}

// The text items of each page (pdf.js), with their position and width.
async function pages(bytes: Uint8Array): Promise<Item[][]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, verbosity: 0 }).promise;
  const out: Item[][] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    out.push(
      content.items.flatMap((item) =>
        "str" in item && item.str ? [{ x: item.transform[4]!, y: item.transform[5]!, width: item.width, str: item.str }] : [],
      ),
    );
  }
  return out;
}

// The text of a page with the isolation marks removed and the items joined by spaces.
const textOf = (items: Item[]) => items.map((item) => item.str).join(" ").replace(/[⁨⁩]/g, "");
const pageWith = (all: Item[][], needle: string) => all.findIndex((items) => textOf(items).includes(needle));

describe("certificate layout at its limits", () => {
  it("prints the certificate ID and a page number on every page, with at most 12 pages", async () => {
    const all = await pages(await buildCertificatePdf(fixture()));
    expect(all.length).toBeLessThanOrEqual(12);
    all.forEach((items, index) => {
      expect(textOf(items)).toContain("Certificate ID: CERT-SAMPLE");
      expect(textOf(items)).toContain("Page " + (index + 1) + " of " + all.length);
    });
  });

  it("keeps each signer's heading, email and browser row on one page", async () => {
    const all = await pages(await buildCertificatePdf(fixture()));
    SIGNER_NAMES.forEach((name, i) => {
      const number = String(i + 1).padStart(2, "0");
      const heading = pageWith(all, name + " · signer");
      expect(heading, name).toBeGreaterThanOrEqual(0);
      expect(pageWith(all, "Email: signer" + number + "@example.test"), name).toBe(heading);
      expect(pageWith(all, "Browser: ZZ UX TEST browser " + (i + 1) + " "), name).toBe(heading);
    });
  });

  it("keeps each document's name and both SHA-256 values on one page, each hash unbroken", async () => {
    const all = await pages(await buildCertificatePdf(fixture()));
    DOCUMENT_NAMES.forEach((name, i) => {
      const page = pageWith(all, name);
      expect(page, name).toBeGreaterThanOrEqual(0);
      expect(pageWith(all, hash(i + 1, "a")), name).toBe(page);
      expect(pageWith(all, hash(i + 1, "b")), name).toBe(page);
      expect(all[page]!.some((item) => item.str.includes(hash(i + 1, "a"))), name).toBe(true);
      expect(all[page]!.some((item) => item.str.includes(hash(i + 1, "b"))), name).toBe(true);
    });
  });

  it("keeps every text item inside the margins", async () => {
    const all = await pages(await buildCertificatePdf(fixture()));
    for (const items of all) {
      for (const item of items) {
        expect(item.x, item.str).toBeGreaterThanOrEqual(0);
        expect(item.x + item.width, item.str).toBeLessThanOrEqual(595 - 47);
      }
    }
  });

  it("prints the sections in order: Signers, Audit trail, Documents, Verification", async () => {
    const all = await pages(await buildCertificatePdf(fixture()));
    const texts = all.flatMap((items) => items.map((item) => item.str.trim()));
    const order = ["Signers", "Audit trail", "Documents", "Verification"].map((title) => texts.indexOf(title));
    order.forEach((position) => expect(position).toBeGreaterThanOrEqual(0));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("prints the firm and company names on page 1, and the scan prompt once", async () => {
    const all = await pages(await buildCertificatePdf(fixture()));
    expect(textOf(all[0]!)).toContain("ZZ UX TEST Holdings Pte Ltd");
    expect(textOf(all[0]!)).toContain("ZZ UX TEST Firm");
    const scans = all.filter((items) => textOf(items).includes("Scan to verify")).length;
    expect(scans).toBe(1);
  });

  it("prints no scan prompt when there is no verification address", async () => {
    const all = await pages(await buildCertificatePdf(fixture({ verifyUrl: null })));
    expect(all.some((items) => textOf(items).includes("Scan to verify"))).toBe(false);
  });

  it("does not throw on extreme values, prints every script, and keeps the card of a CC person short", async () => {
    const report: FontReport = { unsupported: new Set() };
    const names = ["ZZ UX TEST 测试者", "ZZ UX TEST テスト", "ZZ UX TEST اختبار", "ZZ UX TEST परीक्षण"];
    const signers = names.map((name, i) => ({ ...fixture().signers[i]!, name, email: i === 1 ? null : "scripts" + i + "@example.test" }));
    signers.push({
      name: "CC",
      role: null,
      email: "cc.copy@example.test",
      type: "CC",
      accessLabel: "Copy",
      viewedAt: null,
      consentedAt: null,
      signedAt: null,
      ip: null,
      userAgent: null,
      consentIp: null,
      consentUserAgent: null,
    });
    const bytes = await buildCertificatePdf(
      fixture({ title: "W".repeat(200), signers, events: [], verifyUrl: "https://sign.example.test/verify/" + "x".repeat(260) }),
      report,
    );
    const all = await pages(bytes);
    expect([...report.unsupported]).toEqual([]);
    const text = all.map(textOf).join("\n");
    expect(text).toContain("CC");
    expect(text).not.toContain("· cc");
    expect(text).not.toContain("Scan to verify");
  });
});

describe("certificate first page", () => {
  const firstPage = async (overrides: Partial<CertificateInput>) => (await pages(await buildCertificatePdf(fixture(overrides))))[0]!;
  const count = (text: string, part: string) => text.split(part).length - 1;

  it("names the company once, and words the completion time column with SGT", async () => {
    const text = textOf(await firstPage({}));
    expect(count(text, "ZZ UX TEST Holdings Pte Ltd")).toBe(1);
    expect(text).toContain("Completed (SGT)");
    expect(text).not.toContain("Singapore time");
  });

  it("shortens a very long firm name so it stays on the page", async () => {
    const items = await firstPage({ firmName: "ZZ UX TEST " + "Advisory ".repeat(30) });
    for (const item of items) expect(item.x + item.width, item.str).toBeLessThanOrEqual(595 - 47);
    expect(textOf(items)).toMatch(/…\s*·\s*electronic signing/);
  });

  it("ends a cut company name with an ellipsis, and then prints it in full below the summary", async () => {
    const companyName = "ZZ UX TEST " + "Holdings ".repeat(20) + "Endword";
    const items = await firstPage({ companyName });
    const band = items.filter((item) => item.y > 842 - 100);
    expect(textOf(band)).toContain("…");
    expect(textOf(band)).not.toContain("Endword");
    expect(textOf(items.filter((item) => item.y <= 842 - 100))).toContain("Endword");
  });
});
