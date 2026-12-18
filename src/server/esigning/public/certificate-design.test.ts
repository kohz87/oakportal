import { PDFDocument, PDFPage, PageSizes } from "pdf-lib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ESIGN_COLORS } from "../brand-colors";
import { buildCertificatePdf, type CertificateInput } from "./build-certificate-pdf";
import { A4, MARGIN, SECTION_GAP } from "./certificate-cursor";
import { hexRgb } from "./hex-rgb";

// Records every line the certificate draws, with its colour; drawing itself is the real one.
const drawn = vi.hoisted(() => [] as { text: string; color: unknown }[]);
vi.mock("@/lib/pdf-fonts", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/pdf-fonts")>();
  return {
    ...real,
    createPdfFontSet: async (...args: Parameters<typeof real.createPdfFontSet>) => {
      const set = await real.createPdfFontSet(...args);
      const draw: typeof set.draw = (page, text, options) => {
        drawn.push({ text, color: options.color });
        set.draw(page, text, options);
      };
      return { ...set, draw };
    },
  };
});

afterEach(() => {
  vi.restoreAllMocks();
  drawn.length = 0;
});

const OAKTREE = hexRgb(ESIGN_COLORS.oaktree);
const HASH = "a".repeat(64);
const COMPLETED_AT = new Date("2026-12-15T06:00:00Z");

function signer(): CertificateInput["signers"][number] {
  return {
    name: "ZZ UX TEST Signer",
    role: null,
    email: "signer@example.test",
    type: "SIGNER",
    accessLabel: "Email link",
    viewedAt: COMPLETED_AT,
    consentedAt: COMPLETED_AT,
    signedAt: COMPLETED_AT,
    ip: "203.0.113.1",
    userAgent: "ZZ UX TEST browser",
  };
}

function base(): CertificateInput {
  return {
    title: "ZZ UX TEST envelope",
    certificateId: "OAK-TEST-0001",
    completedAt: COMPLETED_AT,
    companyName: "ZZ UX TEST Holdings Pte Ltd",
    firmName: "ZZ UX TEST Firm",
    documents: [{ fileName: "ZZ UX TEST letter.pdf", pageCount: 2, originalSha256: HASH, signedSha256: HASH }],
    signers: [signer()],
    events: [],
    verifyUrl: "https://sign.example.test/verify/OAK-TEST-0001",
  };
}

function short(): CertificateInput {
  return {
    ...base(),
    events: [
      { at: COMPLETED_AT, label: "Signed", who: "ZZ UX TEST Signer", ip: null },
      { at: COMPLETED_AT, label: "Signed", who: "ZZ UX TEST Signer", ip: null },
    ],
  };
}

function long(): CertificateInput {
  const documents = Array.from({ length: 10 }, (_, i) => ({
    fileName: "ZZ UX TEST letter " + (i + 1) + ".pdf",
    pageCount: 2,
    originalSha256: HASH,
    signedSha256: HASH,
  }));
  const signers = Array.from({ length: 10 }, (_, i) => ({ ...signer(), name: "ZZ UX TEST Signer " + (i + 1) }));
  const events = Array.from({ length: 120 }, (_, i) => ({
    at: new Date(COMPLETED_AT.getTime() + i * 60_000),
    label: "Viewed",
    who: "ZZ UX TEST Signer " + ((i % 10) + 1),
    ip: null,
  }));
  return { ...base(), documents, signers, events };
}

interface TextItem {
  str: string;
  x: number;
  y: number;
  width: number;
}

// The pdf.js text item fields this test reads.
interface PdfText {
  str: string;
  transform: number[];
  width: number;
}

// Every text item of every page, with its position in PDF points (origin bottom-left).
async function textItems(bytes: Uint8Array): Promise<{ pages: number; items: TextItem[][]; text: string[] }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, verbosity: 0 }).promise;
  const items: TextItem[][] = [];
  const text: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    const real = content.items.filter((item) => "str" in item) as unknown as PdfText[];
    items.push(real.map((item) => ({ str: item.str, x: item.transform[4]!, y: item.transform[5]!, width: item.width })));
    text.push(real.map((item) => item.str).join(" ").replace(/[⁦-⁩]/g, ""));
  }
  return { pages: doc.numPages, items, text };
}

describe("certificate design", () => {
  it("uses the Oaktree green for the header band and the bar on later pages", async () => {
    const spy = vi.spyOn(PDFPage.prototype, "drawRectangle");
    await buildCertificatePdf(long());
    const calls = spy.mock.calls.map((args) => args[0] as { x: number; width: number; height: number; color: unknown });
    const bands = calls.filter((c) => c.x === 0 && c.width === A4[0]);
    expect(bands.length).toBeGreaterThan(0);
    for (const band of bands) expect(band.color).toEqual(OAKTREE);
    expect(calls.some((c) => c.height === 100)).toBe(true);
    expect(calls.some((c) => c.height === 3)).toBe(true);
    expect(ESIGN_COLORS.oaktree).toBe("#138168");
  }, 120_000);

  it("uses the same green for Completed and the activity dots", async () => {
    const circles = vi.spyOn(PDFPage.prototype, "drawCircle");
    await buildCertificatePdf(short());
    const completed = drawn.find((d) => d.text === "Completed");
    expect(completed?.color).toEqual(OAKTREE);
    const dots = circles.mock.calls
      .map((args) => args[0] as { size: number; color: unknown })
      .filter((c) => c.size === 2.5 && JSON.stringify(c.color) === JSON.stringify(OAKTREE));
    expect(dots).toHaveLength(3);
  }, 120_000);

  it("makes every page exactly A4", async () => {
    for (const input of [short(), long()]) {
      const doc = await PDFDocument.load(await buildCertificatePdf(input));
      for (const page of doc.getPages()) {
        expect(page.getWidth()).toBe(PageSizes.A4[0]);
        expect(page.getHeight()).toBe(PageSizes.A4[1]);
      }
    }
  }, 120_000);

  it("keeps every text inside the margins on every page", async () => {
    const { items } = await textItems(await buildCertificatePdf(long()));
    for (const page of items) {
      for (const item of page) {
        expect(item.x).toBeGreaterThanOrEqual(MARGIN - 1);
        expect(item.x + item.width).toBeLessThanOrEqual(A4[0] - MARGIN + 1);
        expect(item.y).toBeGreaterThanOrEqual(20);
        expect(item.y).toBeLessThanOrEqual(A4[1]);
      }
    }
  }, 120_000);

  it("leaves the same space above all four section headings", async () => {
    const { pages, items } = await textItems(await buildCertificatePdf(short()));
    expect(pages).toBe(1);
    const all = items[0]!;
    for (const heading of ["Signers", "Audit trail", "Documents", "Verification"]) {
      const h = all.find((item) => item.str.trim() === heading)!.y;
      const above = Math.min(...all.map((item) => item.y).filter((y) => y > h + 1));
      expect(above - h).toBeCloseTo(7 + SECTION_GAP + 12, 1);
    }
  }, 120_000);

  it("does not print the file-check sentence", async () => {
    const { text } = await textItems(await buildCertificatePdf(short()));
    const joined = text.join(" ");
    expect(joined).not.toContain("The file check accepts");
    expect(joined).not.toContain("latest version");
    expect(joined).toContain("This certificate records the signing process.");
    expect(joined).toContain("https://sign.example.test/verify/OAK-TEST-0001");
  }, 120_000);
});
