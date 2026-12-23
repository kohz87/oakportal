import { describe, expect, it } from "vitest";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { ParagraphLook } from "./block-look-types";
import { settleMeetings } from "./settle-meetings";

const LINE = { style: "single", size: 0.5, gap: 1 } as const;
const paragraph = (look: ParagraphLook): TiptapNode => ({ type: "paragraph", attrs: { look } });
const listOf = (look: ParagraphLook): TiptapNode => ({ type: "bulletList", attrs: { look: { after: 10, left: 36, hang: 18 } }, content: [{ type: "listItem", content: [paragraph(look)] }] });
const settled = (...blocks: TiptapNode[]) => {
  settleMeetings(blocks);
  return blocks.map((one) => one.attrs!.look);
};
const close = (style: number): ParagraphLook => ({ before: 10, after: 10, meets: { style, alike: true, lines: 0 } });
const framed = (lines: number, between?: typeof LINE): ParagraphLook => ({ over: LINE, under: LINE, meets: { style: 1, lines, ...(between ? { between } : {}) } });

describe("two paragraphs that meet when a document prints", () => {
  it("have no space between them when both are of a style that asks for that, and theirs beside any other", () => {
    expect(settled(paragraph(close(1)), paragraph(close(1)), paragraph(close(2)))).toEqual([{ before: 10, after: 0 }, { before: 0, after: 10 }, { before: 10, after: 10 }]);
    expect(settled(paragraph(close(1)), { type: "table", attrs: { look: null } }, paragraph(close(1)))).toEqual([{ before: 10, after: 10 }, null, { before: 10, after: 10 }]);
  });

  it("at the end of a list take the space of the list away too", () => {
    const blocks = [listOf(close(1)), paragraph(close(1))];
    expect(settled(...blocks)).toEqual([{ after: 0, left: 36, hang: 18 }, { before: 0, after: 10 }]);
    expect(blocks[0]!.content![0]!.content![0]!.attrs!.look).toEqual({ before: 10, after: 0 });
  });

  it("add their spaces up in a file that does", () => {
    const old = (before: number, after: number): ParagraphLook => ({ before, after, meets: { style: 1, lines: 0, adds: { before, after } } });
    expect(settled(paragraph(old(5, 6)), paragraph(old(7, 8)), paragraph(old(0, 9)))).toEqual([{ before: 5, after: 6 }, { before: 13, after: 8 }, { before: 0, after: 9 }]);
  });

  it("are drawn as one block when their lines are the same, with the line that belongs between them", () => {
    expect(settled(paragraph(framed(7)), paragraph(framed(7)), paragraph(framed(7)))).toEqual([{ over: LINE }, null, { under: LINE }]);
    expect(settled(paragraph(framed(7, LINE)), paragraph(framed(7, LINE)))).toEqual([{ over: LINE, under: LINE }, { under: LINE }]);
    expect(settled(paragraph(framed(7)), paragraph(framed(8)))).toEqual([{ over: LINE, under: LINE }, { over: LINE, under: LINE }]);
  });

  it("are left alone when nothing says how they meet", () => {
    const old = [paragraph({ before: 6 }), { type: "paragraph" }, listOf({ after: 3 })];
    const before = structuredClone(old);
    settleMeetings(old);
    expect(old).toEqual(before);
  });
});
