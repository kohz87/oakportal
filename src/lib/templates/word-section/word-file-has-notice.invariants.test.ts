import fc from "fast-check";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { wordSample } from "../../../../tests/helpers/word-sample";
import { findWordNotice } from "./find-word-notice";
import { wordFileHasNotice } from "./word-file-has-notice";

const W = wordSample();
const NOTICES = ["Word-native partial. Open the Word document to edit its content.", "This scope of work is a Word partial and appears in the OakDoc version of this agreement."];
const PLACES = ["text", "header", "footer", "footnote", "table", "text box", "control", "drawing"] as const;
type Place = (typeof PLACES)[number];

describe("a notice for a Word file in the text of a Word file", () => {
  // The words cut anywhere into runs, some in a format of their own, some with what Word puts between and nobody reads; a hyphen as Word may write it.
  const cut = (text: string, at: readonly number[], glue: readonly number[]) => {
    const ends = [...new Set([0, ...at.map((one) => one % text.length), text.length])].sort((a, b) => a - b);
    const between = ["", '<w:proofErr w:type="spellStart"/>', '<w:bookmarkStart w:id="1" w:name="zz"/><w:bookmarkEnd w:id="1"/>', "<w:r><w:tab/></w:r>", "<w:r><w:br/></w:r>", "<w:r><w:softHyphen/></w:r>", '<w:del w:id="2"><w:r><w:delText>ZZ gone</w:delText></w:r></w:del>', "</w:p><w:p>", "<w:r><w:pict><w:txbxContent><w:p><w:r><w:t>ZZ beside</w:t></w:r></w:p></w:txbxContent></w:pict></w:r>"];
    return ends.slice(1).map((end, index) => W.run(text.slice(ends[index], end), index % 2 ? "<w:b/>" : "") + between[(glue[index % Math.max(glue.length, 1)] ?? 0) % between.length]).join("");
  };
  const file = (place: Place, runs: string) => {
    const p = W.p(runs);
    const body: Record<Place, string> = { text: p, header: "", footer: "", footnote: "", table: W.table([W.row([W.text("ZZ"), p])]), "text box": W.p(W.run("ZZ ") + "<w:r><w:pict><w:txbxContent>" + p + "</w:txbxContent></w:pict></w:r>" + W.run(" after")), control: W.control("agreement.serviceSections", p), drawing: W.p('<w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing/></mc:Choice><mc:Fallback><w:pict><w:txbxContent>' + p + "</w:txbxContent></w:pict></mc:Fallback></mc:AlternateContent></w:r>") };
    const parts: Partial<Record<Place, Record<string, string>>> = { header: { "word/header2.xml": "<w:hdr NS>" + p + "</w:hdr>" }, footer: { "word/footer1.xml": "<w:ftr NS>" + p + "</w:ftr>" }, footnote: { "word/footnotes.xml": "<w:footnotes NS><w:footnote>" + p + "</w:footnote></w:footnotes>" } };
    return W.file(W.text("ZZ before") + body[place] + W.text("ZZ behind"), {}, parts[place]);
  };
  const cuts = fc.array(fc.nat(200), { maxLength: 12 });
  const words = fc.array(fc.constantFrom("Word", "word-native", "partial", ".", "Open the Word document", "to edit", "its content", "This scope of work", "is a", "appears in", "agreement", "<", "&", "OakDoc version", "of this", "ZZ", "é", "😀"), { maxLength: 25 }).map((all) => all.join(" "));

  it("is found wherever it stands and however it is split over runs, in capitals too", async () => {
    await fc.assert(
      fc.asyncProperty(fc.constantFrom(...NOTICES), fc.constantFrom(...PLACES), cuts, cuts, words, words, fc.boolean(), async (notice, place, at, glue, before, after, isLoud) => {
        const runs = W.run(before + " ") + cut(isLoud ? notice.toUpperCase() : notice, at, glue) + W.run(" " + after);
        expect(await wordFileHasNotice(await file(place, runs))).toBe(true);
      }),
      { numRuns: 300 },
    );
    const [first] = NOTICES;
    expect(await wordFileHasNotice(await W.file(W.p(W.run("Word") + "<w:r><w:noBreakHyphen/></w:r>" + W.run(first!.slice(5)))))).toBe(true);
    expect(await wordFileHasNotice(await W.file(W.text(first!.replace("-", "\u2011"))))).toBe(true);
  });

  it("is never found in other text: what the text of a page would not be refused for is not refused in Word", async () => {
    const whole = (text: string) => NOTICES.some((notice) => text.toLowerCase().replace(/\s/g, "").includes(notice.toLowerCase().replace(/[\s]/g, "").replace(/\.$/, "")));
    await fc.assert(
      fc.asyncProperty(fc.oneof(words, fc.string({ unit: "grapheme", maxLength: 80 }), fc.tuple(fc.constantFrom(...NOTICES), fc.nat(60)).map(([notice, at]) => notice.slice(0, at) + "x" + notice.slice(at + 1))), fc.constantFrom(...PLACES), cuts, async (raw, place, at) => {
        // Word files hold no control characters.
        const text = raw.replace(/[\u0000-\u001f\ufffe\uffff]/g, "") || "ZZ";
        fc.pre(!whole(text));
        expect(await wordFileHasNotice(await file(place, cut(text, at, [])))).toBe(false);
        expect(findWordNotice("<p>" + text.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</p>")).toBeNull();
      }),
      { numRuns: 300 },
    );
  });

  it("is not looked for in what never prints, and a file that is no Word file is refused in words", async () => {
    const quiet = { "word/comments.xml": "<w:comments NS>" + W.text(NOTICES[0]!) + "</w:comments>", "word/glossary/document.xml": "<w:glossaryDocument NS>" + W.text(NOTICES[0]!) + "</w:glossaryDocument>" };
    expect(await wordFileHasNotice(await W.file(W.text("ZZ"), {}, quiet))).toBe(false);
    const empty = await new JSZip().file("a.txt", "ZZ").generateAsync({ type: "uint8array" });
    for (const bytes of [Buffer.from("ZZ"), empty]) await expect(wordFileHasNotice(bytes)).rejects.toThrow("not a Word document");
  });
});
