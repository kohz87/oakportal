import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { listSections } from "@/lib/templates/sections/list-sections";
import { compareConvertedWords } from "./compare-converted-words";
import { convertOakDoc } from "./convert-oak-doc";
import { wordSample } from "../../../../../tests/helpers/word-sample";

const W = wordSample();

type Piece = { kind: string; inner: readonly Piece[] };
const { piece } = fc.letrec<{ piece: Piece }>((tie) => ({
  piece: fc.oneof(
    { maxDepth: 3 },
    fc.record({ kind: fc.constantFrom("text", "blank", "field", "list", "inline", "signature", "resolutions", "break", "header"), inner: fc.constant([]) }),
    fc.record({ kind: fc.constantFrom("when", "corporate", "directors", "contacts", "officers", "secretary", "partial", "table", "whenRow", "repeatRow", "cell"), inner: fc.array(tie("piece"), { minLength: 1, maxLength: 3 }) }),
  ),
}));

// A made-up file of these pieces: every text and every control's name is used once, so each can be looked for afterwards.
function build(pieces: readonly Piece[]) {
  const conditions: Record<string, OakDocCondition> = {};
  const words: string[] = [];
  const tags: string[] = [];
  let count = 0;
  const word = () => {
    words.push("word" + ++count + "x");
    return words.at(-1)!;
  };
  const field = () => {
    tags.push("custom.f" + ++count);
    return W.field(tags.at(-1)!);
  };
  const when = (content: string) => {
    const name = "c" + ++count;
    conditions[name] = { field: "custom.q" + count, operator: count % 2 ? "truthy" : "notEquals", value: "Yes" };
    tags.push("oakdoc.condition." + name);
    return W.when(name, content);
  };
  const tagged = (tag: string, content: string) => {
    tags.push(tag);
    return /^repeat/.test(tag) ? W.repeat(tag, content) : W.control(tag, content);
  };
  const line = () => W.p(W.run(word() + " ") + field());
  const rows = (inner: readonly Piece[]) => inner.map((one) => W.row([W.text(word()), blocks([one]) + W.p("")])).join("");
  const blocks = (inner: readonly Piece[]): string =>
    inner
      .map(({ kind, inner: within }) => {
        if (kind === "text") return W.text(word());
        if (kind === "blank") return W.p("");
        if (kind === "field") return line();
        if (kind === "list") return W.text("• " + word());
        if (kind === "break") return W.p('<w:r><w:br w:type="page"/></w:r>' + W.run(word()));
        if (kind === "inline") return W.p(W.run(word() + " ") + when(W.run(word())) + W.run(" " + word()));
        if (kind === "signature") return tagged("oakdoc.signature.v1.provider", W.text(word()));
        if (kind === "resolutions") return tagged("resolution.items", W.text("[Numbered resolutions]"));
        if (kind === "header") return W.text(word(), '<w:outlineLvl w:val="0"/>');
        if (kind === "when") return when(blocks(within));
        if (kind === "corporate") {
          const name = "c" + ++count;
          conditions[name] = { field: "director.isCorporate", operator: count % 2 ? "truthy" : "equals", value: "" };
          tags.push("oakdoc.condition." + name);
          return W.when(name, blocks(within));
        }
        if (kind === "directors" || kind === "contacts" || kind === "officers") return tagged("repeat." + kind, blocks(within));
        if (kind === "secretary") return tagged("repeat.officers.secretary", blocks(within) + W.p(W.field("officer.name")));
        if (kind === "partial") return tagged("oakdoc.partial:p" + ++count, blocks(within));
        if (kind === "whenRow") return W.table([W.row([W.text(word())]), when(rows(within)), W.row([W.text(word())])]);
        if (kind === "repeatRow") return W.table([W.row([W.text(word())]), tagged("repeat.shareholders", rows(within))]);
        return kind === "cell" ? W.table([W.row([when(blocks(within)) + W.p(""), W.text(word())])]) : W.table([rows(within)]);
      })
      .join("");
  return { body: blocks(pieces), conditions, words, tags };
}

describe("converting any Word template", () => {
  it("loses no control and no word without saying so, and makes a template that can be saved", { timeout: 60_000 }, async () => {
    let same = 0;
    await fc.assert(
      fc.asyncProperty(fc.array(piece, { minLength: 1, maxLength: 5 }), async (pieces) => {
        const made = build(pieces);
        const bytes = await W.file(made.body, made.conditions);
        let id = 0;
        const converted = await convertOakDoc(bytes, () => "s" + ++id);
        const { doc, fields, notes, repeats } = converted;
        expect(findTemplateDocProblem(doc)).toBeNull();
        const text = JSON.stringify(doc);
        for (const word of made.words) expect(text).toContain(word);

        const rules = new Set(listSections(doc).map(({ attrs }) => attrs.rule?.field));
        const reported = new Set(notes.map((note) => note.tag));
        const carried = (tag: string) => fields.some((one) => one.tag === tag) || Object.values(repeats).includes(tag) || rules.has(made.conditions[tag.replace("oakdoc.condition.", "")]?.field);
        for (const tag of made.tags) expect(carried(tag) || reported.has(tag), tag).toBe(true);

        // Whatever is not carried is in the report, so with nothing there the two documents print the same words.
        const words = await compareConvertedWords(bytes, converted);
        if (words.ran && !notes.some((note) => note.part === "missing")) {
          same += 1;
          // Text for the holders of a post is for one of them now: only with two or three of them may the words differ.
          expect(words.differences.filter((one) => !/^(Two|Three) people hold the post$/.test(one.when))).toEqual([]);
          if (!notes.some((note) => note.code === "officer-one")) expect(words.same).toBe(true);
        }
      }),
      { numRuns: 300 },
    );
    expect(same).toBeGreaterThan(50);
  });
});
