import { expect, it } from "vitest";
import { letterChanges } from "@/lib/templates/versions/letter-changes";
import { partialInputSchema, templateInputSchema } from "./schemas";

const doc = (fontFamily: unknown, page?: unknown) => ({ type: "doc", attrs: { page: page ?? null }, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ", marks: [{ type: "textStyle", attrs: { fontFamily, fontSize: "10.5pt" } }] }] }] });
const isGood = (schema: typeof templateInputSchema | typeof partialInputSchema, contentJson: unknown) => schema.shape.contentJson.safeParse(contentJson).success;

it("a template and a standard clause are saved with fonts of the list only", () => {
  for (const schema of [templateInputSchema, partialInputSchema]) {
    expect(isGood(schema, doc("times"))).toBe(true);
    expect(isGood(schema, doc(null, { font: "arial", sizePt: 10, lineHeight: 1.15, afterPt: 0 }))).toBe(true);
    expect(isGood(schema, doc("Comic Sans MS"))).toBe(false);
    expect(isGood(schema, doc(null, { font: "arial", sizePt: 99, lineHeight: 1.15, afterPt: 0 }))).toBe(false);
  }
});

it("the history says in words how the font of the whole text changed", () => {
  const arial = { font: "arial", sizePt: 10, lineHeight: 1.15, afterPt: 0 } as const;
  expect(letterChanges(null, arial)).toEqual([{ label: "Font of the whole text", before: "Georgia, 11 pt, lines 1.5 high, 8 pt between paragraphs", after: "Arial, 10 pt, lines 1.15 high, 0 pt between paragraphs" }]);
  expect(letterChanges(arial, { ...arial })).toEqual([]);
});
