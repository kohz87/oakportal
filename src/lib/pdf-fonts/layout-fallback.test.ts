import { PDFDocument, rgb } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { createPdfFontSet } from "./create-font-set";

vi.mock("./layout-runs", () => ({
  layoutRuns: () => {
    throw new Error("layout failed");
  },
}));

describe("a line that cannot be laid out", () => {
  it("is drawn in its stored order, so the PDF is still made", async () => {
    const doc = await PDFDocument.create();
    const fonts = await createPdfFontSet(doc);
    await fonts.prepare(["Ann محمد"]);
    const page = doc.addPage([300, 100]);
    fonts.draw(page, "Ann محمد", { x: 10, y: 50, size: 12, color: rgb(0, 0, 0) });
    expect(fonts.measure("Ann محمد", 12)).toBeGreaterThan(0);
    expect((await doc.save()).length).toBeGreaterThan(1000);
  });
});
