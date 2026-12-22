import fc from "fast-check";
import type { TiptapMark, TiptapNode } from "@/lib/templates/tiptap-types";

// Random template blocks for property tests: fields, partials, repeats (whole, unclosed and stray ones), headings, lists and tables.
const words = fc.constantFrom("ZZ text ", "{{company.name}}", "{{meeting.date}}", "{{officer.name}}", "{{ nominee }}", "{{", "}}", "<b>&", "a.", "😀", " ");
const marks = fc.option(fc.constantFrom<TiptapMark[]>([{ type: "bold" }], [{ type: "italic" }, { type: "underline" }]), { nil: undefined });
const text: fc.Arbitrary<TiptapNode> = fc.tuple(fc.array(words, { minLength: 1, maxLength: 3 }), marks).map(([list, on]) => ({ type: "text", text: list.join(""), ...(on ? { marks: on } : {}) }));
const inline = fc.oneof({ weight: 6, arbitrary: text }, { weight: 1, arbitrary: fc.constant<TiptapNode>({ type: "hardBreak" }) });
const line = (value: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: value }] });

const paragraph: fc.Arbitrary<TiptapNode> = fc
  .tuple(fc.array(inline, { maxLength: 3 }), fc.constantFrom(null, "center"))
  .map(([content, textAlign]) => ({ type: "paragraph", attrs: { textAlign }, ...(content.length > 0 ? { content } : {}) }));
const heading: fc.Arbitrary<TiptapNode> = fc.tuple(fc.integer({ min: 1, max: 3 }), fc.array(inline, { maxLength: 2 })).map(([level, content]) => ({ type: "heading", attrs: { level }, content }));
const holder: fc.Arbitrary<TiptapNode> = fc.array(paragraph, { minLength: 1, maxLength: 2 }).chain((content) =>
  fc.constantFrom<TiptapNode>(
    { type: "bulletList", content: [{ type: "listItem", content }] },
    { type: "orderedList", attrs: { start: 3 }, content: [{ type: "listItem", content }] },
    { type: "blockquote", content },
    { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", attrs: { colspan: 2 }, content }] }] },
  ),
);
const token = fc.constantFrom("{{> clause}}", "{{> clause}}", "{{> nowhere}}").map(line);
const plain = fc.oneof({ weight: 4, arbitrary: paragraph }, { weight: 2, arbitrary: heading }, { weight: 1, arbitrary: holder }, { weight: 1, arbitrary: token }, { weight: 1, arbitrary: fc.constant<TiptapNode>({ type: "horizontalRule" }) });
const repeat = fc
  .tuple(fc.constantFrom("{{#each officers as officer}}", "{{#each nothing as item}}"), fc.array(plain, { maxLength: 3 }))
  .map(([open, body]) => [line(open), ...body, line("{{/each}}")]);

// Blocks whose repeats all start and end among them.
export const wholeBlocks: fc.Arbitrary<TiptapNode[]> = fc.array(fc.oneof({ weight: 4, arbitrary: plain.map((block) => [block]) }, { weight: 1, arbitrary: repeat }), { minLength: 1, maxLength: 5 }).map((list) => list.flat());

// Blocks as anybody may have typed them, with repeats that never end or never start.
export const anyBlocks: fc.Arbitrary<TiptapNode[]> = fc
  .array(fc.oneof({ weight: 6, arbitrary: plain }, { weight: 1, arbitrary: fc.constantFrom("{{#each officers as officer}}", "{{/each}}").map(line) }), { minLength: 1, maxLength: 9 });
