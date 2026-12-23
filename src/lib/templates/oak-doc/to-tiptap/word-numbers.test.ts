import { describe, expect, it } from "vitest";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { wordSample } from "../../../../../tests/helpers/word-sample";
import { compareConvertedWords } from "./compare-converted-words";
import { conditionCases } from "./condition-cases";
import { convertOakDoc } from "./convert-oak-doc";

const W = wordSample();
const level = (depth: number, text: string) => '<w:lvl w:ilvl="' + depth + '"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="' + text + '"/></w:lvl>';
const abstract = (id: string, inside: string) => '<w:abstractNum w:abstractNumId="' + id + '">' + inside + "</w:abstractNum>";
const num = (id: string, of: string, more = "") => '<w:num w:numId="' + id + '"><w:abstractNumId w:val="' + of + '"/>' + more + "</w:num>";
const NUMBERING = "<w:numbering NS>" + abstract("1", level(0, "%1.") + level(1, "%1.%2")) + abstract("2", '<w:numStyleLink w:val="ZZList"/>') + abstract("3", '<w:styleLink w:val="ZZList"/>' + level(0, "%1.")) + abstract("4", "")
  + num("7", "1") + num("8", "1") + num("9", "1", '<w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride>') + num("10", "2") + num("11", "4") + "</w:numbering>";
const at = (list: string, depth = 0) => '<w:numPr><w:ilvl w:val="' + depth + '"/><w:numId w:val="' + list + '"/></w:numPr>';
async function convert(body: string, more: { conditions?: Record<string, OakDocCondition>; parts?: Record<string, string> } = {}) {
  const bytes = await W.file(body, more.conditions, { "word/numbering.xml": NUMBERING, ...more.parts });
  let id = 0;
  const made = await convertOakDoc(bytes, () => "s" + ++id);
  return { ...made, words: await compareConvertedWords(bytes, made) };
}
// The number each numbered list starts at.
const starts = (doc: TiptapNode) => doc.content!.filter((node) => node.type === "orderedList").map((node) => [node.attrs?.start ?? 1, node.content!.length]);

describe("the numbers Word writes by itself", () => {
  it("a numbered heading's number is told, and what is under it starts again", async () => {
    const heading = (text: string) => W.text(text, '<w:outlineLvl w:val="0"/>' + at("7"));
    const { doc, notes } = await convert(heading("SCOPE") + W.text("one", at("7", 1)) + W.text("two", at("7", 1)) + heading("FEES") + W.text("three", at("7", 1)));
    expect(notes.filter((note) => note.code === "heading-number").map((note) => /\((.*)\)/.exec(note.what)?.[1])).toEqual(["1.", "2."]);
    expect(starts(doc)).toEqual([[1, 2], [1, 1]]);
  });

  it("lists of one definition go on from each other, unless one says to start again", async () => {
    const { doc } = await convert(W.text("a", at("7")) + W.text("b", at("7")) + W.text("between") + W.text("c", at("8")) + W.text("between") + W.text("d", at("9")) + W.text("e", at("9")));
    expect(starts(doc)).toEqual([[1, 2], [3, 1], [1, 2]]);
    const together = await convert(W.text("a", at("7")) + W.text("b", at("9")));
    expect(starts(together.doc)).toEqual([[1, 1], [1, 1]]);
  });

  it("a list made with a list style keeps its numbers, and one that cannot be read is told", async () => {
    const { doc, notes } = await convert(W.text("a", at("10")) + W.text("b", at("10")));
    expect(starts(doc)).toEqual([[1, 2]]);
    expect(notes).toEqual([]);
    expect((await convert(W.text("a", at("11")))).notes.map((note) => [note.part, note.code])).toEqual([["missing", "list-unknown"]]);
  });
});

describe("what the comparison must not hide", () => {
  it("counts the conditions it could not try", () => {
    const many = (count: number) => Array.from({ length: count }, (_, i): OakDocCondition => ({ field: "custom.zz" + i, operator: "truthy" }));
    expect(conditionCases(many(19))).toMatchObject({ untested: 0, cases: { length: 40 } });
    expect(conditionCases(many(25))).toMatchObject({ untested: 6, cases: { length: 40 } });
  });

  it("a hidden field stays hidden and is told, and the words still match", async () => {
    const { doc, notes, words } = await convert(W.p(W.run("Seen ") + W.field("company.uen", "UEN", "<w:vanish/>") + W.run("after")) + W.p(W.field("custom.secret", "Secret", "<w:vanish/>")));
    expect(JSON.stringify(doc)).not.toContain("{{");
    expect(notes.map((note) => [note.part, note.code, note.tag])).toEqual([["missing", "hidden-field", "company.uen"], ["missing", "hidden-field", "custom.secret"]]);
    expect(words.same).toBe(true);
  });
});

describe("the sentences of the report", () => {
  it("hold no keys, control names or date patterns", async () => {
    const { notes } = await convert(
      W.p(W.run("On ") + W.field("custom.day_date", "Day", "", '<w:date><w:dateFormat w:val="yyyy, MMMM; dd"/></w:date>') + W.field("custom.gone", "Gone", "", "<w:showingPlcHdr/>") + W.field("company.nothing")) + W.control("oakdoc.partial:abc", W.text("part")) + W.control("oakdoc.strange", W.text("odd")) + W.p(W.run("x") + '<w:r><w:sym w:font="Wingdings" w:char="F0A7"/></w:r>'),
      { parts: { "word/header1.xml": "<w:hdr NS>" + W.p(W.field("company.uen")) + "</w:hdr>" } },
    );
    const said = notes.map((note) => note.what);
    expect(said.join(" ")).toContain("printed like 2026, December; 01. It now prints like 1 Dec 2026.");
    for (const one of said) expect(one).not.toMatch(/oakdoc|custom\.|company\.|yyyy|\(sym\)|_/);
  });
});
