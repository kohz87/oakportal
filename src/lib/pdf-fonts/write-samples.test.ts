// Writes sample PDFs for review. Off by default: SAMPLES_DIR=<folder> npx vitest run src/lib/pdf-fonts/write-samples.test.ts
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, it } from "vitest";
import type { CertificateInput } from "@/server/esigning/public/build-certificate-pdf";
import { buildCertificatePdf } from "@/server/esigning/public/build-certificate-pdf";
import { stampSignedPdf, type StampPlacement } from "@/server/esigning/public/stamp-signed-pdf";

const DIR = process.env.SAMPLES_DIR ?? "";

// Made-up names in each script, with a role where one reads well.
const NAMES: { name: string; role: string | null }[] = [
  { name: "سمير الوهمي", role: "Director" },
  { name: "தமிழ் கற்பனை", role: "Manager" },
  { name: "काल्पनिक शर्मा", role: "Engineer" },
  { name: "虚构明", role: null },
  { name: "架空太郎", role: null },
  { name: "Samir سمير", role: "Clerk" },
  { name: "Nguyễn Hư Cấu", role: null },
  { name: "Ali محمد علي 12 (Legal)", role: "مدير" },
];

// The 12 documents, 8 signers and 80 events of the long sample (made up).
function longInput(): CertificateInput {
  const at = Date.UTC(2026, 11, 1, 2, 0);
  const hash = (n: number, c: string) => (n.toString(16).padStart(2, "0") + c).repeat(32).slice(0, 64);
  return {
    title: "Long sample envelope",
    verifyUrl: "https://sign.example.test/verify/CERT-LONG-SAMPLE",
    certificateId: "CERT-LONG-SAMPLE",
    completedAt: new Date(at + 3600000),
    companyName: "Sample Holdings Pte Ltd",
    documents: Array.from({ length: 12 }, (_, i) => ({
      fileName: "Document " + String(i + 1).padStart(2, "0") + " - services agreement.pdf",
      pageCount: 3,
      originalSha256: hash(i + 1, "a"),
      signedSha256: hash(i + 1, "b"),
    })),
    signers: Array.from({ length: 8 }, (_, i) => ({
      name: "Sample Signer " + (i + 1),
      role: i % 2 ? "Director" : null,
      email: "signer" + (i + 1) + "@example.test",
      type: "SIGNER",
      accessLabel: "Email link",
      viewedAt: new Date(at + i * 60000),
      consentedAt: new Date(at + i * 60000 + 1000),
      signedAt: new Date(at + i * 60000 + 2000),
      ip: "203.0.113." + i,
      userAgent: i === 0 ? "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 " + "sample ".repeat(30) : "Mozilla/5.0 sample " + i,
    })),
    events: Array.from({ length: 80 }, (_, i) => ({
      at: new Date(at + i * 30000),
      label: ["Viewed", "Signed", "Reminder sent"][i % 3],
      who: "Sample Signer " + ((i % 8) + 1),
      ip: i % 3 === 1 ? "203.0.113." + (i % 8) : null,
    })),
  };
}

describe.skipIf(!DIR)("sample PDFs", () => {
  it("writes names-certificate.pdf", async () => {
    const input: CertificateInput = {
      ...longInput(),
      title: "Names sample envelope",
      certificateId: "CERT-NAMES-SAMPLE",
      verifyUrl: "https://sign.example.test/verify/CERT-NAMES-SAMPLE",
      documents: [{ fileName: "Sample agreement.pdf", pageCount: 1, originalSha256: "a".repeat(64), signedSha256: "b".repeat(64) }],
      signers: NAMES.map((n, i) => ({
        name: n.name,
        role: n.role,
        email: "name" + (i + 1) + "@example.test",
        type: "SIGNER",
        accessLabel: "Email link",
        viewedAt: null,
        consentedAt: null,
        signedAt: new Date(Date.UTC(2026, 11, 1, 2, i)),
        ip: "203.0.113.9",
        userAgent: "Mozilla/5.0 sample",
      })),
      events: NAMES.map((n, i) => ({ at: new Date(Date.UTC(2026, 11, 1, 2, i)), label: "Signed", who: n.name, ip: "203.0.113.9" })),
    };
    mkdirSync(DIR, { recursive: true });
    writeFileSync(path.join(DIR, "names-certificate.pdf"), await buildCertificatePdf(input));
  });

  it("writes names-stamped.pdf", async () => {
    const blank = await PDFDocument.create();
    blank.addPage([595, 842]);
    const placements: StampPlacement[] = NAMES.flatMap((n, i) => {
      // Box values are fractions of the page.
      const box = { pageNumber: 1, yPercent: 0.05 + i * 0.09, heightPercent: 0.05 };
      return [
        { kind: "text", ...box, xPercent: 0.05, widthPercent: 0.3, text: "Name " + (i + 1) },
        { kind: "text", ...box, xPercent: 0.4, widthPercent: 0.55, text: n.name },
      ] as StampPlacement[];
    });
    mkdirSync(DIR, { recursive: true });
    writeFileSync(path.join(DIR, "names-stamped.pdf"), await stampSignedPdf(await blank.save(), placements));
  });

  it("writes long-certificate.pdf", async () => {
    mkdirSync(DIR, { recursive: true });
    writeFileSync(path.join(DIR, "long-certificate.pdf"), await buildCertificatePdf(longInput()));
  });
});
