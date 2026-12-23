import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it, onTestFinished } from "vitest";
import { compareConvertedWords } from "../../src/lib/templates/oak-doc/to-tiptap/compare-converted-words";
import { convertOakDoc } from "../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { SAMPLE_AGREEMENT } from "../../src/lib/templates/agreement/sample-agreement";
import { convertSample } from "../helpers/convert-sample";
import { printableWord } from "../helpers/printable-word";
import { wordLostLooks } from "../helpers/word-lost-looks";
import { wordSample } from "../helpers/word-sample";
import { PLAIN_LOOK_NOTES } from "../../src/lib/templates/oak-doc/to-tiptap/note-plain-looks";
import { HARMLESS_NOTES, NOTE_WORDS } from "../../scripts/migration/convert-word/note-words";
import { versionProblems } from "../../scripts/migration/convert-word/version-problems";

const SAME = { ran: true, problem: null, cases: 1, untested: 0, same: true, differences: [] };
const FOLDER = new URL("../../src/lib/templates/oak-doc/to-tiptap/", import.meta.url);
const source = readdirSync(FOLDER).filter((name) => !name.includes(".test.")).map((name) => readFileSync(new URL(name, FOLDER), "utf8")).join("\n");
const written = [...source.matchAll(/addNote\(cx, "(?:changed|missing)", "([\w-]+)"/g), ...source.matchAll(/refuse\("([\w-]+)"/g)].map((found) => found[1]!).concat(Object.values(PLAIN_LOOK_NOTES).map(([code]) => code));

describe("what holds a converted version", () => {
  it("has plain words for every note the converter can write, and for no other", () => {
    expect(Object.keys(NOTE_WORDS).sort()).toEqual([...new Set(written)].sort());
  });

  it("every changed note holds it, one nobody has heard of too, unless it is proven harmless", () => {
    for (const code of [...written, "zz-new"]) {
      const { codes, differs } = versionProblems({ notes: [{ part: "changed", code, what: "", place: "" }], words: SAME });
      expect([code, codes, differs.length]).toEqual([code, ...(HARMLESS_NOTES.has(code) ? [[], 0] : [["PRINTS_DIFFERENTLY"], 1])]);
    }
    expect(versionProblems({ notes: [], words: { ...SAME, untested: 1 } }).codes).toEqual(["CONDITIONS_NOT_ALL_TRIED"]);
  });

  it("the harmless ones print the same words, filled in and blank", async () => {
    const W = wordSample();
    // A scope of work with all a letter leaves out: the Word letter does so too.
    const [service] = SAMPLE_AGREEMENT.services;
    const { html } = service!;
    onTestFinished(() => void (service!.html = html));
    service!.html = html + '<p>ZZ see <a href="https://example.com">our page</a></p><hr><p><img src="data:," alt="ZZ picture">ZZ last</p>';
    const proofs: Record<string, string> = {
      "emptied-field": W.p(W.run("Kept ") + W.field("custom.gone", "Gone", "", "<w:showingPlcHdr/>") + W.run("words")),
      "condition-undefined": W.text("Before") + W.when("nowhere", W.text("Always there")) + W.text("After"),
      "person-field-unknown": W.text("Before") + W.repeat("repeat.shareholders", W.p(W.field("shareholder.name") + W.run(" pays ") + W.field("shareholder.zzNothing"))) + W.text("After"),
      "service-wording": W.text("Before") + W.control("agreement.serviceSections", W.text("[Services]")) + W.text("After"),
    };
    expect(Object.keys(proofs).sort()).toEqual([...HARMLESS_NOTES].sort());
    for (const [code, body] of Object.entries(proofs)) {
      const bytes = await W.file(body);
      const made = await convertOakDoc(bytes, () => "s1");
      expect(made.notes.map((note) => note.code)).toEqual([code]);
      expect(await compareConvertedWords(bytes, made)).toMatchObject({ ran: true, same: true, untested: 0 });
    }
  });

  it.each(Object.entries(wordLostLooks()))("holds a version for what Oakportal has not: %s", async (_what, { code, body, styles, margins }) => {
    const made = await convertSample(await printableWord(body, { styles, margins }));
    expect([...new Set(made.notes.map((note) => note.code))]).toEqual([code]);
    expect(versionProblems({ notes: made.notes, words: SAME }).codes).toEqual(["PRINTS_DIFFERENTLY"]);
  });
});
