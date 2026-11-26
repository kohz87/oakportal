import { PDFDocument, degrees } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { stampSignedPdf } from "./stamp-signed-pdf";
import { mapViewToPage } from "./map-view-to-page";

async function pageWith(rotation: number, crop?: [number, number, number, number]) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([600, 800]);
  page.setRotation(degrees(rotation));
  if (crop) page.setCropBox(...crop);
  return page;
}

describe("mapViewToPage", () => {
  it("flips y on an upright page", async () => {
    const m = mapViewToPage(await pageWith(0));
    expect([m.viewWidth, m.viewHeight]).toEqual([600, 800]);
    expect(m.toPage(0, 0)).toEqual({ x: 0, y: 800 });
    expect(m.toPage(600, 800)).toEqual({ x: 600, y: 0 });
  });

  it("maps the view's top-left corner to the right corner of the page when rotated 90 degrees", async () => {
    const m = mapViewToPage(await pageWith(90));
    expect([m.viewWidth, m.viewHeight]).toEqual([800, 600]);
    expect(m.toPage(0, 0)).toEqual({ x: 0, y: 0 });
    expect(m.toPage(800, 600)).toEqual({ x: 600, y: 800 });
  });

  it("maps a 180 degree page", async () => {
    const m = mapViewToPage(await pageWith(180));
    expect(m.toPage(0, 0)).toEqual({ x: 600, y: 0 });
    expect(m.toPage(600, 800)).toEqual({ x: 0, y: 800 });
  });

  it("maps a 270 degree page", async () => {
    const m = mapViewToPage(await pageWith(270));
    expect([m.viewWidth, m.viewHeight]).toEqual([800, 600]);
    expect(m.toPage(0, 0)).toEqual({ x: 600, y: 800 });
    expect(m.toPage(800, 600)).toEqual({ x: 0, y: 0 });
  });

  it("stamps a rotated, cropped page without losing its rotation", async () => {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([600, 800]);
    page.setRotation(degrees(90));
    page.setCropBox(20, 30, 500, 700);
    const out = await stampSignedPdf(await pdf.save(), [
      { pageNumber: 1, xPercent: 0.1, yPercent: 0.1, widthPercent: 0.3, heightPercent: 0.05, kind: "text", text: "Mei Ling Tan" },
    ]);
    const reloaded = (await PDFDocument.load(out)).getPage(0);
    expect(reloaded.getRotation().angle).toBe(90);
  });

  it("starts from the CropBox origin", async () => {
    const m = mapViewToPage(await pageWith(0, [50, 100, 400, 500]));
    expect([m.viewWidth, m.viewHeight]).toEqual([400, 500]);
    expect(m.toPage(0, 0)).toEqual({ x: 50, y: 600 });
    expect(m.toPage(400, 500)).toEqual({ x: 450, y: 100 });
  });
});
