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

  // Review of round 6, fault 1.
  const REGISTER = ["Wolfeschlegelst", "12,345,678.90", "S1234567D", "23/12/2026", "Krungthepmahanakh", "98,765,432.10", "T1234567J", "ZZAB2026", "Shareholders"];
  const row = (cells: string[]) => "<tr>" + cells.map((cell) => "<td><p>" + cell + "</p></td>").join("") + "</tr>";
  const many = (...rows: string[][]) => '<table class="tpl-table"><tbody>' + rows.map(row).join("") + "</tbody></table>";
  const WIDE = '<p><img alt="" style="width:900px;height:10px" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="></p>';
  const held = (text: string, words: string[]) => words.filter((word) => !text.includes(word));

  it("leaves names, amounts, dates and ID numbers of a register with many columns whole, too wide or not", async () => {
    const made = await printed(many(REGISTER, REGISTER));
    expect(held(made.items.join("|"), REGISTER)).toEqual([]);
  }, 60_000);

  it("breaks a long address in such a register, and nothing that has room", async () => {
    const cells = ["ZZ", "12,345,678.90", LONG, "S1234567D", "23/12/2026", "zz.somebody@example.com"];
    const made = await printed(many(cells, cells));
    expect(made.size).toBe((await printed("")).size);
    expect(held(made.items.join("|"), cells.filter((one) => one !== LONG))).toEqual([]);
    expect(made.text.split(LONG)).toHaveLength(3);
  }, 60_000);

  it("breaks an address at its signs where that is enough", async () => {
    const address = "zz.somename.of.somebody@department-of-something.example.com/a_long/path_of/some.page";
    const made = await printed(many([address, address, "ZZ"]));
    expect(made.size).toBe((await printed("")).size);
    const pieces = made.items.filter((one) => one !== "ZZ start of the text" && one !== "ZZ");
    expect(pieces.length).toBeGreaterThan(2);
    expect(pieces.filter((one) => !/[@./_-]$/.test(one) && !address.endsWith(one))).toEqual([]);
  }, 60_000);

  it.each([
    ["an amount", "S$" + "1,234,567,".repeat(9) + "890.00"],
    ["digits", "1234567890".repeat(10)],
    ["an ID", "ZZ12345678".repeat(10)],
    ["a date", "Wednesday,23.December.2026,".repeat(3) + "2026.12.23T10.00.00Z"],
  ])("never breaks %s, however long", async (_what, word) => {
    const made = await printed("<p>" + word + "</p>");
    expect(made.items).toContain(word);
  }, 60_000);

  it("breaks nothing when something else, such as a picture, keeps the page too wide", async () => {
    // Chrome prints a page at most a third smaller, and cuts off what is wider still.
    const word = LONG.slice(-110);
    const made = await printed(table(["ZZ", word, "ZZ"]) + WIDE);
    expect(made.items).toContain(word);
    expect(made.size).toBeLessThan((await printed("")).size);
  }, 60_000);

  it("prints a table in a clause as wide as the room it has, so that the page keeps its size and no word of it breaks", async () => {
    const plain = await printed("");
    const inClause = (cells: string[]) => many(cells).replace('class="tpl-table"', 'class="tpl-table" style="margin-left:36pt"');
    const made = await printed(inClause(REGISTER.slice(0, 5)));
    expect(made.size).toBe(plain.size);
    expect(made.right).toBeLessThanOrEqual(190.5);
    expect(held(made.items.join("|"), REGISTER.slice(0, 5))).toEqual([]);
    // One that has room beside it on its page stands as it always has.
    const own = await printed(inClause(["ZZ", "ZZ last"]), true);
    expect(own.size).toBe(plain.size);
  }, 60_000);
});
