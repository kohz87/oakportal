import { existsSync } from "node:fs";
import type { makeSheetRuler as MakeSheetRuler } from "@/components/editor/sheets/make-sheet-ruler";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { NAMED_AGREEMENT } from "@/lib/templates/agreement/named-agreement";
import { fieldNames } from "@/lib/templates/own-fields/field-names";
import { joinNumberedParts } from "@/lib/templates/sections/parts/join-numbered-parts";
import { nameMissingFields } from "@/lib/templates/name-missing-fields";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { editedDocumentHtml } from "@/server/generation/edited-document-html";
import { readEditableHtml } from "@/server/generation/read-editable-html";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { cutTableSections } from "./helpers/cut-table-sections";
import { openTemplateScreen, type TemplateScreenProps } from "./helpers/open-template-screen";
import { readPdfPages } from "./helpers/read-pdf-pages";
import { readSheetPages } from "./helpers/read-sheet-pages";
import { showScreenCode } from "./helpers/show-screen-code";

const WORDS = "the company hereby resolves consideration under agreement directors shall authorised notwithstanding any of and to be".split(" ");
const words = (count: number, from = 0) => Array.from({ length: count }, (_, at) => WORDS[(at * 7 + from + Math.floor(at / 5)) % WORDS.length]).join(" ");
const line = (text: string, fontSize?: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text, ...(fontSize ? { marks: [{ type: "textStyle", attrs: { fontSize } }] } : {}) }] });
const section = (id: string, attrs: Record<string, unknown>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { id, title: "ZZ " + id, use: "on", rule: null, numbered: false, pageBreakBefore: false, repeat: null, ...attrs }, content });
const table = (rows: number): TiptapNode => ({ type: "table", content: Array.from({ length: rows }, (_, at) => ({ type: "tableRow", content: [14, 30].map((count) => ({ type: "tableCell", content: [line(words(count, at))] })) })) });
const signature: TiptapNode = { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name", "date"], purpose: null, place: null } };
const LONG: TiptapNode = { type: "doc", content: [...Array.from({ length: 9 }, (_, at) => line(words(45, at), at === 2 ? "14pt" : undefined)), table(12), ...Array.from({ length: 3 }, (_, at) => line(words(45, at)))] };
const MARGINS = { top: 25, right: 20, bottom: 25, left: 20 };
// Numbers and bullets are drawn on the screen and are text in a PDF; cells beside each other may be read in another order.
const letters = (text: string) => [...text.replace(/[^A-Za-z]/g, "")].sort().join("");

const OLD_CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { DocumentFontsProvider } from "@/components/editor/DocumentFontsProvider";
  import { DocumentEditor } from "@/app/(staff)/documents/generated/[id]/_components/DocumentEditor";
  window.openScreen = (props) => createRoot(document.getElementById("app")).render(<AppRouterContext.Provider value={{ push() {}, refresh() {} }}><ToastProvider><DocumentFontsProvider fonts={["arial", "times"]}><DocumentEditor title="ZZ UX TEST Letter" documentId="zz" revision={1} {...props} /></DocumentFontsProvider></ToastProvider></AppRouterContext.Provider>);
`;

// The sheets of the other editors against the PDF of the same text, in a real Chrome: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("the sheets of a template, a section of the library and an older document in Chrome", () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(() => browser?.close());
  const newPage = async () => {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1000 });
    return page;
  };
  const expectSame = async (page: Page, html: string, header?: string) => {
    const sheets = await readSheetPages(page);
    const pages = await readPdfPages(await htmlToPdf({ html, pageSize: "A4", margins: MARGINS, header }));
    expect(pages.length).toBeGreaterThan(2);
    expect(sheets.map(({ text }) => letters(text))).toEqual(pages.map(letters));
    for (const { height } of sheets) expect(Math.abs(height - 1122.5)).toBeLessThanOrEqual(1);
  };
  const openTemplate = async (props: TemplateScreenProps) => {
    const page = await newPage();
    await (await openTemplateScreen(page)).open(props);
    return page;
  };

  it("a template: its sections that are on, with the names of their fields, wording of the library and an agreement", async () => {
    const parts = [
      section("open", { use: "required" }, line("{{company.name}}"), ...Array.from({ length: 6 }, (_, at) => line(words(50, at) + " {{meetingDate}} " + words(20, at)))),
      section("lib", { numbered: true }, line("{{> zz_long}}")),
      section("off", { use: "off" }, line("ZZ off " + words(60))),
      section("next", { pageBreakBefore: true }, line("{{director.name}}, " + words(30)), line(words(30, 3), "9pt")),
      // A table in pieces, whose last one is off.
      ...cutTableSections({ id: "t", cut: 1, head: ["ZZ Name", "ZZ Role", "ZZ Email"], row: ["{{director.name}} " + words(30), words(90), "{{director.email}}"], total: "ZZ Total", widths: [null, null, null] }).map((one, at) => ({ ...one, attrs: { ...one.attrs, repeat: null, ...(at === 2 ? { use: "off" } : {}) } })),
      section("services", {}, line("ZZ Services"), { type: "oakAgreement", attrs: { prints: { part: "services", startsPage: false } } }),
      section("end", {}, ...Array.from({ length: 7 }, (_, at) => line(words(60, at))), line("I agree."), signature),
    ];
    const page = await openTemplate({ contentJson: { type: "doc", attrs: { letter: "now" }, content: parts }, words: { zz_long: { ...LONG, attrs: { letter: "now" } } } });
    const contentJson = { type: "doc", attrs: { letter: "now" }, content: parts.filter((one) => one.attrs!.use !== "off") };
    const zzLong = { ...LONG, attrs: { letter: "now" } };
    await expectSame(page, nameMissingFields(renderTemplateHtml({ contentJson, data: {}, partials: [{ name: "zz_long", contentJson: zzLong }], agreement: NAMED_AGREEMENT, namesBlanks: true })));
  }, 60_000);

  // Fields somebody gave a name much longer than their code, and a table that was cut where it is written for each person.
  const NAMED = "The registered name of the bank that lends, with its branch and the country it is in";
  const FIELDS = { fields: [{ key: "bank", label: NAMED, type: "text" }] };
  const row = (...cells: string[]): TiptapNode => ({ type: "table", attrs: { look: { left: 0, cut: 1 } }, content: [{ type: "tableRow", content: cells.map((text) => ({ type: "tableCell", content: [line(text)] })) }] });
  const asked = (from: number) => Array.from({ length: 14 }, (_, at) => line(words(12, at + from) + " {{bank}} " + words(9, at) + " {{bank}}."));

  it("a template whose fields have long names of their own, also of the library and in a signature block, and a numbered heading over words for each person", async () => {
    const zzLoan = { ...LONG, attrs: { letter: "now", fields: [{ key: "zz_term", label: "How long the loan runs, with every time it may be renewed", type: "text" }] }, content: Array.from({ length: 12 }, (_, at) => line(words(11, at) + " {{zz_term}} " + words(8, at))) } as TiptapNode;
    const content = [
      section("open", { use: "required" }, ...asked(0)),
      section("lib", { numbered: true }, line("{{> zz_loan}}")),
      section("head", { numbered: true }, line("ZZ LENDERS"), row("ZZ Lender", "{{bank}}"), row(words(60), words(40))),
      section("body", { repeat: "directors", partOf: "head" }, ...Array.from({ length: 5 }, () => row("{{director.name}} {{item.zz_part}}", words(60)))),
      section("end", { numbered: true }, ...asked(3), { type: "oakSignature", attrs: { ...signature.attrs, role: "For {{bank}}" } }),
    ];
    const attrs = { fields: [...FIELDS.fields, { key: "item.zz_part", label: "Which part of the loan this person gives", type: "text" }] };
    const page = await openTemplate({ contentJson: { type: "doc", attrs, content }, words: { zz_loan: zzLoan } });
    const printed = joinNumberedParts({ type: "doc", attrs: { ...attrs, letter: "now" }, content: content.map((one) => ({ ...one, attrs: { ...one.attrs, repeat: null } })) });
    const names = fieldNames(printed, new Map([["zz_loan", zzLoan]]));
    expect(names.size).toBe(3);
    await expectSame(page, nameMissingFields(renderTemplateHtml({ contentJson: printed, data: {}, partials: [{ name: "zz_loan", contentJson: zzLoan }], namesBlanks: true }), null, names));
  }, 60_000);

  it("a section of the library whose field has a long name of its own", async () => {
    const contentJson: TiptapNode = { type: "doc", attrs: { letter: "now", ...FIELDS }, content: [...asked(0), ...asked(4), ...asked(8)] };
    const page = await openTemplate({ contentJson, library: { numbered: false } });
    await expectSame(page, nameMissingFields(renderTemplateHtml({ contentJson, data: {}, partials: [], namesBlanks: true }), null, fieldNames(contentJson, new Map())));
  }, 60_000);

  it("a section of the library, with the heading and the number it prints with", async () => {
    const page = await openTemplate({ contentJson: { ...LONG, attrs: { letter: "now" } }, library: { numbered: true, heading: "ZZ KEPT HEADING" } });
    // The heading stands beside the text, not in it.
    const heading = await page.evaluate(() => document.querySelector(".oak-paper > p")!.textContent);
    expect(heading).toBe("ZZ KEPT HEADING");
    const contentJson: TiptapNode = { type: "doc", attrs: { letter: "now" }, content: [section("one", { use: "required", numbered: true }, line("ZZ KEPT HEADING"), ...LONG.content!)] };
    const pages = await readPdfPages(await htmlToPdf({ html: renderTemplateHtml({ contentJson, data: {}, partials: [] }), pageSize: "A4", margins: MARGINS }));
    const sheets = await readSheetPages(page);
    expect(pages.length).toBeGreaterThan(2);
    expect(sheets.map(({ text }, at) => letters((at === 0 ? heading : "") + text))).toEqual(pages.map(letters));
  }, 60_000);

  it("an older made document with pictures and words that stand in no paragraph is right from the opening", async () => {
    const page = await newPage();
    // Without a size, and the last one heavy, so that it isn't read at once.
    const draw = (width: number, height: number) =>
      page.evaluate((w, h) => {
        const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
        const pen = canvas.getContext("2d")!;
        const dots = pen.createImageData(w, h);
        for (let at = 0; at < dots.data.length; at++) dots.data[at] = at % 4 === 3 ? 255 : Math.floor(Math.abs(Math.sin(at) * 1e4)) % 256;
        pen.putImageData(dots, 0, 0);
        return '<img src="' + canvas.toDataURL("image/png") + '" alt="ZZ">';
      }, width, height);
    const [small, heavy] = [await draw(90, 40), await draw(600, 700)];
    const loose = Array.from({ length: 30 }, (_, at) => "<p>" + words(8, at) + "</p>" + small + (at % 2 ? "ZZ loose <strong>words</strong> " + words(4, at) : "")).join("");
    const body = loose + "<ul><li>ZZ point " + words(30) + "</li><li><p>ZZ other</p></li></ul>" + heavy + "<p>" + words(300) + "</p>" + heavy;
    const stored = wrapDocumentHtml(readEditableHtml(body), "gelasio");
    await (await showScreenCode(page, { code: OLD_CODE, action: () => "export const saveDocumentContentAction = async () => ({ ok: true, revision: 2 });", address: "/documents/generated/zz/edit" }))();
    await page.evaluate((json) => (window as unknown as { openScreen(props: unknown): void }).openScreen(JSON.parse(json)), JSON.stringify({ initialHtml: readEditableHtml(stored), letter: null, paper: { pageSize: "A4", margins: MARGINS } }));
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await expectSame(page, stored);
  }, 60_000);

  it("a picture that isn't read yet has its room in the first look at the pages", async () => {
    const page = await newPage();
    const code = 'import "@/styles/index.css"; import { makeSheetRuler } from "@/components/editor/sheets/make-sheet-ruler"; Object.assign(window, { makeSheetRuler });';
    await (await showScreenCode(page, { code, action: () => "module.exports = {};", address: "/zz" }))();
    const pages = await page.evaluate(async () => {
      // So large that reading it takes longer than the fonts.
      const canvas = Object.assign(document.createElement("canvas"), { width: 3000, height: 3000 });
      const dots = new ImageData(3000, 3000);
      for (let at = 0; at < dots.data.length; at++) dots.data[at] = at % 4 === 3 ? 255 : (at * 7919) % 251;
      canvas.getContext("2d")!.putImageData(dots, 0, 0);
      const file = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
      const picture = '<p><img src="' + URL.createObjectURL(file!) + '" alt="ZZ"></p>';
      const { makeSheetRuler } = window as unknown as { makeSheetRuler: typeof MakeSheetRuler };
      const box = { width: 794, height: 1123, top: 94, textWidth: 643, textHeight: 934 } as Parameters<ReturnType<typeof MakeSheetRuler>["measure"]>[1];
      const ruler = makeSheetRuler();
      const look = async (body: string) => (await ruler.measure({ body, font: "gelasio", ownNumbers: false }, box, { own: null, textWidthMm: 170 })).pages;
      // The fonts are there from the first look.
      await look("<p>ZZ</p>");
      return look(picture.repeat(3));
    });
    expect(pages).toBe(3);
  }, 60_000);

  it.each(["gelasio", { font: "arial", sizePt: 10, lineHeight: 1.15, afterPt: 6 }] as const)("an older made document, kept as HTML, in %o", async (font) => {
    const body = renderTemplateHtml({ contentJson: { type: "doc", content: [section("one", { numbered: true }, ...LONG.content!), section("two", { pageBreakBefore: true }, ...LONG.content!, signature)] }, data: {}, partials: [] });
    const stored = wrapDocumentHtml(readEditableHtml(body), font);
    const initialHtml = readEditableHtml(stored);
    const page = await newPage();
    await (await showScreenCode(page, { code: OLD_CODE, action: () => "export const saveDocumentContentAction = async () => ({ ok: true, revision: 2 });", address: "/documents/generated/zz/edit" }))();
    await page.evaluate((json) => (window as unknown as { openScreen(props: unknown): void }).openScreen(JSON.parse(json)), JSON.stringify({ initialHtml, letter: typeof font === "string" ? null : font, paper: { pageSize: "A4", margins: MARGINS } }));
    await page.waitForSelector(".tpl-paper .ProseMirror");
    // What is stored prints as it is until somebody types; then what the editor makes of it is.
    const nowHtml = () => page.evaluate(() => document.querySelector<HTMLInputElement>("input[name=html]")!.value);
    expect(await nowHtml()).toBe(initialHtml);
    await expectSame(page, editedDocumentHtml(stored, await nowHtml()).content);
    await page.click(".ProseMirror p");
    await page.keyboard.type("ZZ TYPED ");
    await expectSame(page, editedDocumentHtml(stored, await nowHtml()).content);
    expect(await nowHtml()).toContain("ZZ TYPED");
  }, 60_000);
});
