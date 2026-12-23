// @vitest-environment node
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { chromePath } from "./chrome-path";
import { htmlToPdf } from "./html-to-pdf";

const WORKSPACE = { top: 25, right: 20, bottom: 25, left: 20 };
const OWN = { top: 40, right: 60, bottom: 90, left: 35.5 };
const words = "ZZ words that go on for more than one line of any page. ".repeat(60);
const pageOf = (margins?: PageMargins) => renderTemplateHtml({ contentJson: { type: "doc", ...(margins ? { attrs: { margins } } : {}), content: [{ type: "paragraph", content: [{ type: "text", text: words }] }] }, data: {}, partials: [] });

// Where the letterhead and the text of the first page stand, in millimetres from its top left corner.
async function printed(html: string, header: string) {
  const page = await (await getDocument({ data: await htmlToPdf({ html, pageSize: "A4", margins: WORKSPACE, header, footer: "<p>LETTERFOOT</p>" }), verbosity: 0 }).promise).getPage(1);
  const mm = (points: number) => Math.round((points * 254) / 72) / 10;
  const items = (await page.getTextContent()).items.flatMap((item) => ("str" in item && item.str.trim() ? [{ text: item.str, left: mm(item.transform[4] as number), right: mm((item.transform[4] as number) + item.width), y: mm(841.89 - (item.transform[5] as number)) }] : []));
  const [band, text] = [items.filter((item) => item.text.startsWith("LETTER")), items.filter((item) => !item.text.startsWith("LETTER"))];
  return { band, text: { left: Math.min(...text.map((one) => one.left)), right: Math.max(...text.map((one) => one.right)), top: Math.min(...text.map((one) => one.y)), bottom: Math.max(...text.map((one) => one.y)) } };
}

describe.runIf(existsSync(chromePath()))("page margins of a template's own, in the PDF", () => {
  it("move the text and leave the letterhead where the workspace has it, and a tall letterhead is never printed over", async () => {
    const [usual, own, tall] = await Promise.all([printed(pageOf(), "<p>LETTERHEAD</p>"), printed(pageOf(OWN), "<p>LETTERHEAD</p>"), printed(pageOf({ ...OWN, top: 5 }), "<p>LETTERHEAD</p>".repeat(8))]);
    expect(own.band).toEqual(usual.band);
    expect(usual.band).toHaveLength(2);
    expect(Math.abs(usual.text.left - 20)).toBeLessThan(0.3);
    expect(Math.abs(own.text.left - 35.5)).toBeLessThan(0.1);
    // The first line stands a line's height under its margin, the last one above the lower one, and no line goes past the right one.
    expect(own.text.top - 40).toBeCloseTo(usual.text.top - 25, 0);
    expect(own.text.bottom).toBeLessThanOrEqual(297 - 90);
    expect(own.text.bottom).toBeGreaterThan(297 - 90 - 12);
    expect(own.text.right).toBeLessThanOrEqual(210 - 60 + 0.1);
    expect(own.text.right).toBeGreaterThan(210 - 60 - 15);
    expect(tall.text.top).toBeGreaterThan(Math.max(...tall.band.filter((one) => one.text === "LETTERHEAD").map((one) => one.y)));
  }, 60_000);

  it("measure the letterhead without running or fetching anything in it", async () => {
    let asked = 0;
    const server = createServer((_request, response) => void (asked++, response.end()));
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    try {
      const at = "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/zz.png";
      const { text } = await printed(pageOf({ ...OWN, top: 5 }), '<p id="zz">LETTERHEAD</p><img src="' + at + '" alt=""><img src="x:" alt="" onerror="document.getElementById(\'zz\').style.height=\'500px\'">');
      expect(asked).toBe(0);
      expect(text.top).toBeLessThan(60);
    } finally {
      server.close();
    }
  }, 60_000);
});
