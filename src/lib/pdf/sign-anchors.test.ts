// @vitest-environment node
import { existsSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import type { PageMargins } from "@/lib/templates/template-page-css";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { chromePath } from "./chrome-path";
import { htmlToSignablePdf } from "./html-to-signable-pdf";
import { linkSignMarks } from "./link-sign-marks";
import { readSignAnchors } from "./read-sign-anchors";

const hasChrome = existsSync(chromePath());
const MARGINS = { top: 25, right: 20, bottom: 25, left: 20 };
const para = (text: string, link?: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text, ...(link ? { marks: [{ type: "link", attrs: { href: link } }] } : {}) }] });
const sign: TiptapNode = { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name", "date"] } };
const each: TiptapNode = { type: "oakSection", attrs: { id: "sign", title: "Sign", use: "required", rule: null, numbered: false, pageBreakBefore: false, repeat: "directors" }, content: [sign] };
const rows = (count: number) => Array.from({ length: count }, (_, i) => ({ key: "officer:" + i, values: { "director.name": "ZZ Tan" } }));
const page = (lines: number, people: number, margins?: PageMargins) =>
  renderTemplateHtml({ contentJson: { type: "doc", ...(margins ? { attrs: { margins } } : {}), content: [para("ZZ our site", "https://zz.example/real"), ...Array.from({ length: lines }, (_, i) => para("Line " + i)), each] }, data: { "repeat.directors": rows(people) }, partials: [] });

// Where the words of a page start, as shares from the top left, to hold the boxes against what is really printed.
async function wordsOn(pdf: Uint8Array) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(pdf), useSystemFonts: false, verbosity: 0 }).promise;
  const found: { page: number; text: string; x: number; y: number }[] = [];
  for (let n = 1; n <= doc.numPages; n += 1) {
    const one = await doc.getPage(n);
    const { width, height } = one.getViewport({ scale: 1 });
    for (const item of (await one.getTextContent()).items) if ("str" in item && item.str.trim()) found.push({ page: n, text: item.str, x: item.transform[4] / width, y: 1 - item.transform[5] / height });
  }
  return found;
}

describe("the marks of a printed signature block", () => {
  it("become links only for marks that are whole, each once, and a PDF without marks is left alone", async () => {
    const html = page(0, 2);
    const { marks, html: linked } = linkSignMarks(html);
    expect(marks.map(({ mark }) => mark.key)).toEqual(["sign|officer:0|1|signature", "sign|officer:0|1|date", "sign|officer:1|1|signature", "sign|officer:1|1|date"]);
    expect(linked).not.toContain("data-sign");
    expect(linkSignMarks(html + html).marks).toHaveLength(4);
    expect(linkSignMarks('<span data-sign="nonsense">x</span><span data-sign="{}">y</span>')).toEqual({ html: "xy", marks: [] });
    const plain = new Uint8Array([1, 2, 3]);
    expect((await readSignAnchors(plain, [])).bytes).toBe(plain);
  });

  it.runIf(hasChrome)("have their exact place read from a real PDF, with margins of its own too, move to the next page with the text, and leave no address behind", async () => {
    const [short, long, wide, narrow] = await Promise.all([page(3, 12), page(26, 2), page(3, 12, { top: 60, right: 10, bottom: 15, left: 45 }), page(3, 2, { top: 19.1, right: 19.1, bottom: 15, left: 19.1 })].map((html) => htmlToSignablePdf({ html, pageSize: "A4", margins: MARGINS })));
    expect(short!.anchors).toHaveLength(24);
    expect(new Set(short!.anchors.map((one) => one.page)).size).toBeGreaterThan(1);
    expect(long!.anchors[0]!.page).toBeGreaterThan(short!.anchors[0]!.page);
    // The first line to sign on stands at the left margin of the text.
    for (const [printed, left] of [[short!, 20], [wide!, 45], [narrow!, 19.1]] as const) expect(Math.abs(printed.anchors[0]!.x * 210 - left)).toBeLessThan(0.3);
    for (const { bytes, anchors } of [short!, long!, wide!, narrow!]) {
      const words = await wordsOn(bytes);
      for (const one of anchors) {
        // The line of underscores lies inside the box, on the box's page.
        const line = words.filter((word) => word.page === one.page && word.text.includes("___") && word.y > one.y && word.y <= one.y + one.height + 0.002);
        expect(line, one.key).toHaveLength(1);
        expect(Math.abs(line[0]!.x - one.x)).toBeLessThan(one.field === "date" ? 0.09 : 0.01);
        expect(one.height).toBeGreaterThan(one.field === "signature" ? 0.04 : 0.01);
        expect(one.width).toBeLessThan(0.4);
      }
      const saved = await PDFDocument.load(bytes);
      const raw = saved.context.enumerateIndirectObjects().map(([, object]) => object.toString()).join("\n") + Buffer.from(bytes).toString("latin1");
      expect(raw).not.toMatch(/sign-[0-9a-f]{8}|\.invalid/);
      expect(raw).toContain("https://zz.example/real");
    }
  }, 60_000);

  // A line that stands where a Word template has it: the box to sign in is the room beside it, and nothing moves for that.
  it.runIf(hasChrome)("reach over the room beside a line with a place of its own, and move nothing", async () => {
    const placed = (text: string, above: number, below: number): TiptapNode => ({ type: "oakSignature", attrs: { role: "", fields: ["signature"], purpose: "provider", place: { line: { type: "paragraph", content: [{ type: "text", text }] }, above, below } } });
    const html = (above: number, below: number) => renderTemplateHtml({ contentJson: { type: "doc", content: [...Array.from({ length: 4 }, () => para("ZZ start")), placed("____________", above, below), para("ZZ under"), placed("\u00a0", 0, below), para("ZZ end")] }, data: {}, partials: [] });
    const [bare, roomy] = await Promise.all([html(0, 0), html(40, 30)].map((one) => htmlToSignablePdf({ html: one, pageSize: "A4", margins: MARGINS })));
    expect(await wordsOn(roomy!.bytes)).toEqual(await wordsOn(bare!.bytes));
    const mm = (share: number) => share * 297;
    const [line, blank] = roomy!.anchors.map((one, index) => ({ up: mm(bare!.anchors[index]!.y - one.y), more: mm(one.height - bare!.anchors[index]!.height), wide: one.width * 210 }));
    expect([line!.up, line!.more].map((one) => Math.round(one))).toEqual([14, 25]);
    expect([blank!.up, blank!.more].map((one) => Math.round(one))).toEqual([0, 11]);
    expect(blank!.wide).toBeGreaterThan(165);
    expect(line!.wide).toBeLessThan(40);
  }, 60_000);

  // Its room can run past the end of a page, above the line or under it: the box is the part on the page of the line.
  it.runIf(hasChrome)("are on the page of their line, inside its text, wherever the page ends", async () => {
    const placed = (above: number, below: number): TiptapNode => ({ type: "oakSignature", attrs: { role: "", fields: ["signature"], purpose: "provider", place: { line: { type: "paragraph", content: [{ type: "text", text: "____________" }] }, above, below } } });
    const cases = ([[60, 100], [60, 0], [0, 100]] as const).flatMap(([above, below]) => [25, 27, 28, 29, 30, 32].map((lines) => ({ above, below, lines })));
    for (const { above, below, lines } of cases) {
      const html = renderTemplateHtml({ contentJson: { type: "doc", content: [...Array.from({ length: lines }, () => para("ZZ")), placed(above, below), para("ZZ end")] }, data: {}, partials: [] });
      const { bytes, anchors } = await htmlToSignablePdf({ html, pageSize: "A4", margins: MARGINS });
      const line = (await wordsOn(bytes)).find(({ text }) => text.includes("___"))!;
      const [box] = anchors;
      const says = [above, below, lines].join();
      expect([says, anchors.length, box!.page]).toEqual([says, 1, line.page]);
      expect(line.y, says).toBeGreaterThan(box!.y);
      expect(line.y, says).toBeLessThanOrEqual(box!.y + box!.height + 0.002);
      expect(box!.y * 297, says).toBeGreaterThan(24.4);
      expect((box!.y + box!.height) * 297, says).toBeLessThan(272.5);
    }
  }, 120_000);
});
