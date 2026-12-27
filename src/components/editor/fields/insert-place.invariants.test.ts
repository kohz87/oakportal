import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildEditorExtensions } from "../editor-extensions";
import { goToInsertPlace } from "./go-to-insert-place";
import { insertPlace } from "./insert-place";

const open = (text: string) => new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] } });
const startOf = (editor: Editor) => {
  let start = 0;
  editor.state.doc.descendants((node, pos) => void (start === 0 && node.isText && (start = pos)));
  return start;
};
const placeAt = (editor: Editor, from: number, to = from) => {
  const start = startOf(editor);
  const { doc } = editor.state;
  const place = insertPlace({ doc, selection: TextSelection.create(doc, start + from, start + to) });
  return { from: place.from - start, to: place.to - start, spaced: place.spaced };
};
// Each is one word; what stands between two of them is not.
const WORDS = ["Director", "don't", "Zoë", "Zoe\u{308}", "12", "S$100,000", "US$1,234.50", "SGD 10,000", "5.5%", "2026/12/27", "27.12.2026", "27 December 2026", "Dec 27, 2026", "2026年12月27日", "zz@example.com", "zz.ux-test@example.com.sg", "https://example.com/zz?a=1", "www.example.com", "example.com.sg/zz"];
const CODES = ["{{company.name}}", "{{zz_amount}}"];
const BETWEEN = [" ", ", ", " (", ") ", "; "];
const put = (text: string, at: number) => {
  const editor = open(text);
  const start = startOf(editor);
  editor.commands.setTextSelection(start + at);
  const { space, go } = goToInsertPlace(editor.state);
  editor.chain().command(go).insertContent({ type: "text", text: space + "{{zz}}" }).run();
  const after = editor.state.doc.textContent;
  editor.destroy();
  return after;
};

describe("where a field goes in", () => {
  it("is behind the word or the field the cursor is in the middle of, and exactly at the cursor when that stands between words", () => {
    fc.assert(
      fc.property(fc.array(fc.tuple(fc.constantFrom(...WORDS, ...CODES), fc.constantFrom(...BETWEEN)), { minLength: 1, maxLength: 5 }), fc.nat(), (parts, seed) => {
        const text = parts.map(([word, between]) => word + between).join("ZZ. ");
        const at = seed % (text.length + 1);
        let start = 0;
        let expected = { from: at, to: at, spaced: false };
        for (const [word, between] of parts) {
          const end = start + word.length;
          if (at > start && at < end) expected = { from: end, to: end, spaced: !CODES.includes(word) && !word.endsWith("日") };
          start = end + between.length;
          if (at === start + 1) expected = { from: start + 2, to: start + 2, spaced: true };
          start += 4;
        }
        const last = text.length;
        const editor = open(text);
        const place = placeAt(editor, at);
        editor.destroy();
        expect(place).toEqual(at > last ? { from: last, to: last, spaced: false } : expected);
      }),
      { numRuns: 500 },
    );
  });

  // Regression: a line of Chinese or Thai was taken as one word, so the field went to its end.
  it("stands between two words of a writing without spaces, close behind the cursor and with no space before it", () => {
    for (const text of ["本公司董事会决议批准如下事项并授权", "ผู้ถือหุ้นของบริษัท", "取締役会は次の事項を承認した"]) {
      const words = [...new Intl.Segmenter("en", { granularity: "word" }).segment(text)].map(({ index }) => index).concat(text.length);
      for (let at = 0; at <= text.length; at++) {
        const editor = open(text);
        const end = words.find((one) => one >= at)!;
        expect(placeAt(editor, at), text + " " + at).toEqual({ from: end, to: end, spaced: false });
        editor.destroy();
      }
      expect(words.length).toBeGreaterThan(3);
    }
  });

  it("never cuts an amount, a date or an address in two", () => {
    expect(put("S$100,000 only", 4)).toBe("S$100,000 {{zz}} only");
    expect(put("email zz@example.com now", 10)).toBe("email zz@example.com {{zz}} now");
    expect(put("2026/12/27", 3)).toBe("2026/12/27 {{zz}}");
    expect(put("付款S$100,000给", 6)).toBe("付款S$100,000 {{zz}}给");
  });

  it("is the selected words when some are selected, wherever they begin", () => {
    const editor = open("ZZ Director signs");
    expect(placeAt(editor, 5, 9)).toEqual({ from: 5, to: 9, spaced: false });
    editor.destroy();
  });

  // Regression: a field picked with the cursor in the middle of "Director" cut the word in two.
  it("comes behind the word with a space before it", () => {
    expect(put("ZZ Director signs", 6)).toBe("ZZ Director {{zz}} signs");
  });
});
