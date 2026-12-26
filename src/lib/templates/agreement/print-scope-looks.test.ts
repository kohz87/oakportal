import { expect, it } from "vitest";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { printScopeLooks } from "./print-scope-looks";

const field = (key: string, look?: object): TiptapNode => ({ type: "text", text: "{{" + key + "}}", ...(look ? { marks: [{ type: "fieldLook", attrs: { date: null, letterCase: null, paragraphs: false, ...look } }] } : {}) });
const line = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content: [{ type: "paragraph", content }] });
const texts = (doc: TiptapNode) => doc.content![0]!.content!.map(({ text }) => text).join("");
const data = { service: { startDate: "1 Dec 2026", variantName: "ZZ Annual", fields: { note: "{{service.startDate}}" } } };

it("writes the parts of a date and capitals into a scope of work, and leaves every other field to its HTML", () => {
  const parts = line(field("service.startDate", { date: "d" }), field("service.startDate", { date: "MMMM" }), field("service.startDate", { date: "yyyy" }), field("service.variantName", { letterCase: "upper" }), field("service.variantName"));
  expect(texts(printScopeLooks(parts, data))).toBe("1December2026ZZ ANNUAL{{service.variantName}}");
});

it("gives the same object back when nothing prints in a way of its own, and keeps a field without a value or with braces in it", () => {
  for (const same of [line(field("service.startDate")), line(field("service.endDate", { date: "yyyy" })), line(field("service.fields.note", { letterCase: "upper" }))]) expect(printScopeLooks(same, data)).toBe(same);
});
