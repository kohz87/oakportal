// @vitest-environment node
import { existsSync } from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { chromePath } from "./chrome-path";
import { htmlToPdf } from "./html-to-pdf";

const LONG = "zz" + "abcdefghijklmnopqrstuvwxyz".repeat(5) + "@example.com";
const TEXT = "<p>ZZ start of the text</p>";
const MARGINS = { top: 25, right: 20, bottom: 25, left: 20 };
const table = (cells: string[]) => '<table class="tpl-table"><tbody><tr>' + cells.map((cell) => "<td><p>" + cell + "</p></td>").join("") + "</tr></tbody></table>";

// The size of the letters of the first line, in points, how far right any text goes, in millimetres, and all the words with nothing between them.
async function printed(body: string, own = false) {
  const html = wrapDocumentHtml(TEXT + body, "gelasio", "now", own ? MARGINS : null);
  const page = await (await getDocument({ data: await htmlToPdf({ html, pageSize: "A4", margins: MARGINS }), verbosity: 0 }).promise).getPage(1);
  const items = (await page.getTextContent()).items.flatMap((item) => ("str" in item && item.str.trim() ? [item] : []));
  return { size: Math.round(items[0]!.height * 10) / 10, right: Math.max(...items.map((item) => ((item.transform[4] as number) + item.width) * (25.4 / 72))), text: items.map((item) => item.str).join("").replace(/\s/g, ""), items: items.map((item) => item.str) };
}

describe.runIf(existsSync(chromePath()))("a value too long for its place, in the PDF", () => {
  it.each([
    ["in a table cell", table(["ZZ Name", LONG, "ZZ Shares held"])],
    ["in two cells of a row, one across two columns", table(["ZZ", LONG, LONG]).replace("</tbody>", '<tr><td colspan="2"><p>' + LONG + "</p></td><td><p>ZZ</p></td></tr></tbody>")],
    ["twice in one text", table(["ZZ Name", LONG + " and " + LONG])],
    ["in a paragraph", "<p>" + LONG + "</p>"],
  ])("goes on in the next line %s, and the document keeps its size", async (_where, body) => {
    const plain = await printed("");
    for (const own of [false, true]) {
      const made = await printed(body, own);
      expect(made.size).toBe(plain.size);
      expect(made.right).toBeLessThanOrEqual(own ? 210 : 190.5);
      // Every letter is still there.
      expect(made.text.split(LONG).length).toBe(body.split(LONG).length);
    }
  }, 60_000);

  it("leaves a text that fits as it was", async () => {
    const made = await printed(table(["ZZ Name", "zz.a.long.address.that.goes@example.com", "ZZ Shares"]));
    expect(made.items).toContain("zz.a.long.address.that.goes@example.com");
  }, 60_000);
});
