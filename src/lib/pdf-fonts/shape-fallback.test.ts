import { PDFDocument, rgb } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { createPdfFontSet } from "./create-font-set";

vi.mock("./shape-run", () => ({
  shapeRun: () => {
    throw new Error("shaping failed");
  },
}));

describe("a run that cannot be shaped", () => {
  it("is drawn the plain way, so the PDF is still made", async () => {
    const doc = await PDFDocument.create();
    const fonts = await createPdfFontSet(doc);
    await fonts.prepare(["محمد"]);
    const page = doc.addPage([300, 100]);
    fonts.draw(page, "محمد", { x: 10, y: 50, size: 12, color: rgb(0, 0, 0) });
    expect(fonts.measure("محمد", 12)).toBeGreaterThan(0);
    expect((await doc.save()).length).toBeGreaterThan(1000);
  });
});
