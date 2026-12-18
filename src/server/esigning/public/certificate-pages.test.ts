import { describe, expect, it } from "vitest";
import type { CertificateInput } from "./build-certificate-pdf";
import { buildCertificatePdf } from "./build-certificate-pdf";

const URL = "https://sign.example.test/verify/CERT-SAMPLE";
const SECTIONS = ["Documents", "Signers", "Audit trail", "Verification"];
const hash = (n: number, c: string) => (n.toString(16).padStart(2, "0") + c).repeat(32).slice(0, 64);
const SIGNER_NAMES = ["Alex Tan", "Priya Nair", "Lee Wei Ming", "Sara Khan", "Omar Haddad", "Mei Lin", "Ravi Kumar", "Jo Park"];

// Made-up sample: 12 documents, 8 signers (one with a long browser string), 80 events.
function fixture(overrides: { verifyUrl?: string | null; signers?: CertificateInput["signers"] } = {}): CertificateInput & { verifyUrl: string | null } {
  const at = Date.UTC(2026, 11, 1, 2, 0);
  const signers: CertificateInput["signers"] = overrides.signers ?? SIGNER_NAMES.map((name, i) => ({
    name,
    role: i % 2 ? "Director" : null,
    email: "signer" + i + "@example.test",
    type: "SIGNER",
    accessLabel: "Email link",
    viewedAt: new Date(at + i * 60000),
    consentedAt: new Date(at + i * 60000 + 1000),
    signedAt: new Date(at + i * 60000 + 2000),
    ip: "203.0.113." + i,
    userAgent: i === 0 ? "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 sample " + "build ".repeat(20) : "Mozilla/5.0 sample " + i,
  }));
  return {
    title: "Sample services envelope",
    certificateId: "CERT-SAMPLE",
    completedAt: new Date(at + 3600000),
    companyName: "Sample Holdings Pte Ltd",
    documents: Array.from({ length: 12 }, (_, i) => ({
      fileName: "Document " + String(i + 1).padStart(2, "0") + " - services agreement.pdf",
      pageCount: 3,
      originalSha256: hash(i + 1, "a"),
      signedSha256: hash(i + 1, "b"),
    })),
    signers,
    events: Array.from({ length: 80 }, (_, i) => ({
      at: new Date(at + i * 30000),
      label: ["Viewed", "Signed", "Reminder sent"][i % 3],
      who: SIGNER_NAMES[i % 8],
      ip: i % 3 === 1 ? "203.0.113." + (i % 8) : null,
    })),
    verifyUrl: overrides.verifyUrl === undefined ? URL : overrides.verifyUrl,
  };
}

interface Line {
  x: number;
  y: number;
  str: string;
}

// The text items of each page, grouped into rows from the top of the page down.
async function pages(bytes: Uint8Array): Promise<Line[][][]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, verbosity: 0 }).promise;
  const out: Line[][][] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    const items: Line[] = content.items.flatMap((item) => ("str" in item && item.str ? [{ x: item.transform[4], y: Math.round(item.transform[5]), str: item.str }] : []));
    const rows = new Map<number, Line[]>();
    for (const item of items) rows.set(item.y, [...(rows.get(item.y) ?? []), item]);
    out.push([...rows.entries()].sort((a, b) => b[0] - a[0]).map(([, row]) => row.sort((a, b) => a.x - b.x)));
  }
  return out;
}

// The text of each row on a page, joined with spaces and trimmed. The header row (certificate ID and page number) is kept apart.
const rowsText = (page: Line[][]) => page.map((row) => row.map((item) => item.str).join(" ").trim());
const bodyOf = (page: Line[][]) => rowsText(page).filter((text) => !text.startsWith("Certificate ID:"));
const isHeading = (text: string) => SECTIONS.some((s) => text === s || text === s + " (continued)");

describe("certificate pages", () => {
  it("does not print a role that only repeats the kind", async () => {
    const [signer] = fixture().signers;
    const made = await pages(await buildCertificatePdf(fixture({ signers: [{ ...signer!, name: "Alex Tan", role: "Signer" }] })));
    const text = made.flatMap(rowsText).join("\n").replace(/[\u2068\u2069]/g, "");
    expect(text).toContain("Alex Tan · signer");
    expect(text).not.toContain("(Signer)");
  });

  it("runs to more than two pages", async () => {
    expect((await pages(await buildCertificatePdf(fixture()))).length).toBeGreaterThan(2);
  });

  it("repeats the certificate ID and the page x of y on every page", async () => {
    const all = await pages(await buildCertificatePdf(fixture()));
    all.forEach((page, i) => {
      const text = rowsText(page).join("\n");
      expect(text).toContain("Certificate ID: CERT-SAMPLE");
      expect(text).toContain("Page " + (i + 1) + " of " + all.length);
    });
  });

  it("restates the section on a page that starts mid-section", async () => {
    const all = await pages(await buildCertificatePdf(fixture()));
    expect(all.flatMap((page) => bodyOf(page)).some((text) => text === "Audit trail (continued)")).toBe(true);
    for (const page of all.slice(1)) {
      expect(isHeading(bodyOf(page)[0])).toBe(true);
    }
  });

  // One fixture leaves every break in one place, so these step the document count and the title's height: across the set, a
  // document straddles the page break and each later heading reaches the last rows of a page.
  const shifted = () =>
    Array.from({ length: 12 }, (_, extra) => [0, 1, 2].map((titleRows) => {
      const input = fixture();
      // Each of these words is nearly a row wide, so the title grows by exactly one row apiece.
      input.title = "T" + (" " + "W".repeat(50)).repeat(titleRows);
      input.documents = Array.from({ length: 12 + extra }, (_, i) => ({ ...input.documents[0], fileName: "Paper " + (i + 1) + ".pdf", originalSha256: hash(i + 1, "a"), signedSha256: hash(i + 1, "b") }));
      return input;
    })).flat();

  it("never leaves a section heading as the last line of a page", async () => {
    for (const input of shifted()) {
      for (const page of await pages(await buildCertificatePdf(input))) {
        const body = bodyOf(page);
        expect(isHeading(body[body.length - 1])).toBe(false);
      }
    }
  }, 60000);

  it("keeps each document's name and both hashes on one page", async () => {
    for (const input of shifted()) {
      const all = await pages(await buildCertificatePdf(input));
      for (const d of input.documents) {
        const holder = all.find((page) => rowsText(page).some((text) => text.startsWith(d.fileName)));
        expect(holder, d.fileName).toBeDefined();
        const text = rowsText(holder!).join("\n").replace(/\s+/g, "");
        expect(text).toContain(d.originalSha256);
        expect(text).toContain(d.signedSha256);
      }
    }
  }, 60000);

  it("keeps each signer's name, Email and Browser lines on one page", async () => {
    const input = fixture();
    const all = await pages(await buildCertificatePdf(input));
    for (const s of input.signers) {
      const start = new RegExp("^" + s.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ".* · signer(\\s+#\\d+)?$");
      const holder = all.find((page) => bodyOf(page).some((text) => start.test(text)));
      expect(holder, s.name).toBeDefined();
      const body = bodyOf(holder!);
      expect(body).toContain("Email: " + s.email);
      expect(body.some((text) => text.startsWith("Browser:"))).toBe(true);
    }
  });

  it("prints the verification address", async () => {
    const all = await pages(await buildCertificatePdf(fixture()));
    const last = rowsText(all[all.length - 1]).join("\n");
    expect(last).toContain(URL);
    expect(last).not.toContain("latest version");
  });

  it("still prints the closing note when there are no events", async () => {
    const all = await pages(await buildCertificatePdf({ ...fixture(), events: [] }));
    expect(rowsText(all[all.length - 1]).join("\n")).toContain("This certificate records the signing process.");
  });

  it("prints no address when none is configured", async () => {
    const all = await pages(await buildCertificatePdf(fixture({ verifyUrl: null })));
    const text = all.map((page) => rowsText(page).join("\n")).join("\n");
    expect(text).not.toContain("http");
    expect(text).toContain("Check this certificate at the verification page");
  });

  it("restates a signer whose details run longer than a page", async () => {
    const huge = "Mozilla/5.0 sample " + Array.from({ length: 900 }, (_, i) => "token" + i).join(" ");
    const signers = fixture().signers.map((s, i) => (i === 0 ? { ...s, userAgent: huge } : s));
    const all = await pages(await buildCertificatePdf(fixture({ signers })));
    const restated = all.slice(1).flatMap((page) => bodyOf(page)).filter((text) => text.startsWith("Alex Tan") && text.endsWith("(continued)"));
    expect(restated.length).toBeGreaterThan(0);
  });

  it("keeps an Arabic name before its role", async () => {
    const signers = fixture().signers.map((s, i) => (i === 1 ? { ...s, name: "محمد علي", role: "Director" } : s));
    const all = await pages(await buildCertificatePdf(fixture({ signers })));
    const row = all.flatMap((page) => page).find((r) => r.some((item) => item.str.includes("Director")));
    expect(row).toBeDefined();
    const role = row!.find((item) => item.str.includes("Director"))!;
    const arabic = row!.filter((item) => /\p{Script=Arabic}/u.test(item.str));
    expect(arabic.length).toBeGreaterThan(0);
    for (const item of arabic) expect(item.x).toBeLessThan(role.x);
  });

  it("keeps the page count after an Arabic file name, and the name before an Arabic role", async () => {
    const input = fixture();
    input.documents = [{ ...input.documents[0], fileName: "عقد الخدمة" }];
    input.signers = [{ ...input.signers[0], name: "محمد", role: "مدير عام" }];
    const rows = (await pages(await buildCertificatePdf(input))).flatMap((page) => page);
    const arabic = (row: Line[]) => row.filter((item) => /\p{Script=Arabic}/u.test(item.str));

    const document = rows.find((row) => row.some((item) => item.str.includes("pages")))!;
    const count = document.find((item) => item.str.includes("pages"))!;
    for (const item of arabic(document)) expect(item.x).toBeLessThan(count.x);

    // Name first, then the bracketed role: the leftmost Arabic text is the name.
    const signer = rows.find((row) => row.some((item) => item.str.includes("signer")) && arabic(row).length > 0)!;
    const bracket = signer.find((item) => item.str.includes("("))!;
    expect(arabic(signer)[0].x).toBeLessThan(bracket.x);
  });
});
