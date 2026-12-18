import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { createPdfFontSet } from "@/lib/pdf-fonts";
import type { CertificateInput } from "./build-certificate-pdf";
import { A4, CARD_GAP, MARGIN, type Cursor } from "./certificate-cursor";
import { drawSignerCard } from "./draw-signer-card";
import { hexRgb } from "./hex-rgb";

const at = new Date("2026-12-01T02:00:00Z");
const signer = (extra: Partial<CertificateInput["signers"][number]> = {}): CertificateInput["signers"][number] => ({
  name: "ZZ UX TEST Signer",
  role: null,
  email: "zz.signer@example.test",
  type: "SIGNER",
  accessLabel: "Email link",
  viewedAt: at,
  consentedAt: at,
  signedAt: at,
  ip: "203.0.113.1",
  userAgent: "ZZ UX TEST browser",
  ...extra,
});

// Draws one card from the given height and records what was written.
async function draw(one: CertificateInput["signers"][number], y = A4[1] - MARGIN) {
  const doc = await PDFDocument.create();
  const fonts = await createPdfFontSet(doc);
  const drawn: { text: string; color: unknown }[] = [];
  const write = fonts.draw.bind(fonts);
  fonts.draw = (page, text, options) => {
    drawn.push({ text, color: options.color });
    write(page, text, options);
  };
  const c: Cursor = { doc, page: doc.addPage(A4), y, fonts };
  drawSignerCard(c, one, 0, false);
  return { c, drawn };
}

describe("drawSignerCard", () => {
  it("moves a card that misses the page by the first row's padding to the next page whole", async () => {
    const roomy = await draw(signer());
    // A card that is not the first also leaves CARD_GAP above itself, except at the top of a new page.
    const height = A4[1] - MARGIN - roomy.c.y - CARD_GAP;
    const { c } = await draw(signer(), MARGIN + CARD_GAP + height - 1);
    expect(c.doc.getPageCount()).toBe(2);
    // The whole card is on the new page, so the cursor is as far down it as on an empty page.
    expect(c.y).toBeCloseTo(roomy.c.y + CARD_GAP, 3);
  });

  it("uses the signer's stored colour, and the position's colour when that cannot be read", async () => {
    const heading = async (color: string) => (await draw(signer({ color }))).drawn[0]!;
    expect((await heading("#0E9F6E")).color).toEqual(hexRgb("#0E9F6E"));
    expect((await heading("green")).color).toEqual(hexRgb("#4F46E5"));
  });

  it("prints a dash for a signing address that was not recorded", async () => {
    const texts = (await draw(signer({ ip: null }))).drawn.map((item) => item.text);
    expect(texts).not.toContain("unknown");
    // Viewed has no address or device, agreed has neither here, and signed has no address.
    expect(texts.filter((text) => text === "-")).toHaveLength(5);
  });
});
