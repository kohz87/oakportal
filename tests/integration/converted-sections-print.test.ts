// @vitest-environment node
import "./load-test-env";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { liveSectionRows } from "@/lib/live-doc/sections/live-section-rows";
import { chromePath } from "@/lib/pdf/chrome-path";
import { convertDocxToPdf } from "@/lib/pdf/convert-docx-to-pdf";
import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";
import { renderDocumentDocx } from "@/server/generation/render-document-docx";
import { createTemplate } from "@/server/templates/create-template";
import { convertSample } from "../helpers/convert-sample";
import { readPdfFonts } from "../helpers/read-pdf-fonts";
import { textsOfPdf } from "../helpers/texts-of-pdf";
import { wordSample } from "../helpers/word-sample";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeSetupPage } from "./helpers/make-setup-page";

// The real Chrome and LibreOffice, which stands in for Word: skipped where one of them is not installed.
const ready = existsSync(chromePath()) && spawnSync("soffice", ["--version"]).status === 0;
const NEW_PAGE = "<w:pageBreakBefore/>";
const FONT = (name: string) => '<w:rFonts w:ascii="' + name + '" w:hAnsi="' + name + '" w:cs="' + name + '"/><w:sz w:val="22"/>';

// A made-up Word template: text in Arial, one line in Times New Roman, a list of directors inside a condition, a place for resolutions, and a new page to sign with each director.
async function wordFile(): Promise<Uint8Array> {
  const W = wordSample();
  const words = (text: string, font = "Arial") => W.run(text, FONT(font));
  const field = (tag: string) => W.field(tag, tag, FONT("Arial"));
  return W.file(
    [
      W.p(words("Resolutions of ") + field("company.name")),
      W.p(words("In Times: made in Singapore.", "Times New Roman")),
      W.when("listed", W.p(words("Present were:")) + W.repeat("repeat.directors", W.p(words("Present: ") + field("director.name")))),
      W.p(words("RESOLVED THAT:")),
      W.control("resolution.items", W.p(words("[Numbered resolutions]"))),
      W.p(words("Signed on ") + field("resolution.date"), NEW_PAGE),
      W.repeat("repeat.directors", W.p(words("______________")) + W.p(field("director.name"))),
    ].join(""),
    { listed: { field: "custom.listed", operator: "equals", value: "Yes" } },
  );
}

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("converted-print");
  for (const name of ["ZZ Tan Ah Kow", "ZZ Lim Bee Hoon"]) await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "DIRECTOR", name, isCurrent: true } });
  const each = await t.clause("zz-each", "", "I, {{director.name}}, consent on a page of my own.");
  await db.templatePartial.update({ where: { id: each.id }, data: { header: null, settings: { repeat: "directors", pageBreakBefore: true, numbered: false } } });
}, 60_000);
afterAll(() => deleteTestWorkspace(db, t.workspaceId));

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const say = (live: LiveDocument, id: string, said: string): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node) => (node.attrs!.id === id ? { ...node, content: [...node.content!, line(said)] } : node)) } });
const plain = (html: string) => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/^[\s\S]*<body[^>]*>/, "").replace(/<[^>]+>|&[a-z]+;/g, " ").replace(/[^A-Za-z0-9]/g, "");
const sorted = (text: string) => [...text].sort().join("");

describe.skipIf(!ready)("a template converted from Word, with lists of people, one inside a condition, and sections added to the document (integration)", () => {
  it("says the same on the page, in the PDF and in Word, on the same pages, in the same letters", async () => {
    const doc = stampLetter((await convertSample(await wordFile())).doc, "now");
    const templateId = (await createTemplate(t.ctx, { name: "ZZ UX TEST Converted", category: "RESOLUTION", pageSize: "A4", contentJson: doc })).value.id;
    const page = makeSetupPage(t.ctx, t.company.id, templateId, { masterValues: { "resolution.date": "2026-12-25", "custom.listed": "Yes", "custom.bankName": "ZZ Bank" } });
    await page.read();
    const ids = baseSectionIds(page.live.state);
    const slot = ids.find((id) => page.live.state.sections[id]!.pattern?.attrs.repeat === "resolutions")!;
    await page.add([{ id: "here-bank", library: "zz-bank" }, { id: "here-own", own: { name: "ZZ Own", category: "RESOLUTION", wording: "RESOLVED that ZZ own words be kept.", use: "on" } }], ids.flatMap((id) => (id === slot ? ["here-bank", "here-own"] : [id])));
    await page.add([{ id: "here-each", library: "zz-each" }], [...baseSectionIds(page.live.state), "here-each"]);
    page.edit(say(page.live, "here-own", "ZZTYPED under it."));
    expect(page.company.problems).toEqual([]);
    expect(liveSectionRows(page.live).flatMap(({ number }) => number ?? [])).toEqual(["1.", "2."]);
    const { result, documentId } = await page.generate();
    expect(result).toMatchObject({ status: "GENERATED" });

    const row = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(row.content).toContain("ZZTYPED under it.");
    expect(plain(row.content)).toBe(plain(renderLiveHtml(page.live)));
    const word = await convertDocxToPdf(await renderDocumentDocx(t.ctx, row));
    if (word.kind !== "pdf") throw new Error("LibreOffice made no PDF.");
    await finaliseGeneratedDocument(t.ctx, { documentId });
    const pdf = new Uint8Array((await readGeneratedPdf(t.ctx, { documentId })).bytes);
    const [printed, inWord] = [await textsOfPdf(pdf), await textsOfPdf(word.bytes)];
    // The first page, the one to sign, and a page for each of the two directors.
    expect(printed.words).toHaveLength(4);
    expect(inWord.words).toEqual(printed.words);
    expect(sorted(printed.words.join(""))).toBe(sorted(plain(row.content)));
    const fonts = await readPdfFonts(pdf);
    expect(fonts.fonts).toEqual(["LiberationSans", "LiberationSerif"]);
    expect((await readPdfFonts(word.bytes)).fonts).toEqual(fonts.fonts);
  }, 120_000);
});
