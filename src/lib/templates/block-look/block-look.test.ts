import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { BLOCK_LOOK_SCHEMAS } from "./block-look-schemas";
import { LINE_KINDS, LINE_SIZES, LINE_STYLES, LIST_BRACKETS, LIST_MARKS, LIST_NUMBERS, PAGE_HOLDS, type BlockLook, type ListForm, type ListMark } from "./block-look-types";
import { dropEmptyLooks } from "./drop-empty-looks";
import { lookStyle } from "./look-style";
import { readLookMarker } from "./read-look-marker";
import { roundPoints } from "./round-points";
import { splitLookStyle } from "./split-look-style";
import { writeLookMarker } from "./write-look-marker";

const points = (min: number, max: number) => fc.integer({ min: min * 20, max: max * 20 }).map((value) => roundPoints(value / 20));
const maybe = <T,>(one: fc.Arbitrary<T>) => fc.option(one, { nil: undefined });
const drawn = fc.record({ style: fc.constantFrom(...LINE_STYLES), size: fc.constantFrom(...LINE_SIZES) });
const placed = fc.record({ style: fc.constantFrom(...LINE_STYLES), size: fc.constantFrom(...LINE_SIZES), gap: points(0, 31) });
const height = fc.constantFrom(...LINE_KINDS).chain((kind) => (kind === "times" ? fc.integer({ min: 50, max: 800 }).map((value) => value / 100) : points(1, 200)).map((value) => ({ kind, value })));
const four = <T,>(one: fc.Arbitrary<T>) => fc.record({ top: one, right: one, bottom: one, left: one });
const clean = <T extends object>(look: T) => Object.fromEntries(Object.entries(look).filter(([, value]) => value !== undefined)) as T;
const number = fc.integer({ min: 1, max: 2 ** 31 });
const meets = fc.record({ style: number, alike: maybe(fc.constant(true as const)), lines: fc.oneof(fc.constant(0), number), between: maybe(placed), adds: maybe(fc.record({ before: points(0, 400), after: points(0, 400) })) }).map(clean);
const form = fc.record({ numbers: fc.constantFrom(...LIST_NUMBERS), around: fc.constantFrom(...(Object.keys(LIST_BRACKETS) as ListForm["around"][])) }).filter(({ numbers, around }) => numbers !== "decimal" || around !== "stop");
const paragraph = fc.record({ before: maybe(points(0, 400)), after: maybe(points(0, 400)), line: maybe(height), left: maybe(points(-100, 500)), right: maybe(points(-100, 500)), first: maybe(points(-300, 300)), over: maybe(placed), under: maybe(placed), tabs: maybe(fc.uniqueArray(points(1, 1200), { minLength: 1, maxLength: 40 }).map((stops) => stops.sort((a, b) => a - b))), room: maybe(fc.constant(true as const)), pages: maybe(fc.subarray([...PAGE_HOLDS], { minLength: 1 })), meets: maybe(meets) });
const list = fc.oneof(fc.record({ after: maybe(points(0, 400)) }), fc.record({ after: maybe(points(0, 400)), left: points(-100, 500), hang: points(0, 300), mark: maybe(fc.constantFrom(...(Object.keys(LIST_MARKS) as ListMark[]))), form: maybe(form) }));
const table = fc.record({ left: points(-100, 500), width: maybe(points(10, 1200)), seam: maybe(fc.constantFrom(...LINE_SIZES)), cut: maybe(fc.integer({ min: 1, max: 9999 })) });
const cell = fc.record({ lines: four(fc.option(drawn)), padding: four(points(0, 100)), align: fc.constantFrom("top" as const, "middle" as const, "bottom" as const), width: maybe(points(1, 1200)), height: maybe(points(1, 1200)), whole: maybe(fc.constant(true as const)), exact: maybe(fc.constant(true as const)), edge: maybe(fc.record({ top: fc.option(drawn), bottom: fc.option(drawn) })) });
const anyLook = fc.oneof(
  paragraph.map((look) => ({ kind: "paragraph", look: clean(look) }) as BlockLook),
  list.map((look) => ({ kind: "list", look: clean(look) }) as BlockLook),
  fc.constant({ kind: "tab", look: {} } as BlockLook),
  table.map((look) => ({ kind: "table", look: clean(look) }) as BlockLook),
  cell.map((look) => ({ kind: "cell", look: clean(look) }) as BlockLook),
);
const TAG = { paragraph: ["<p", "</p>"], list: ["<ul", "<li><p>ZZ</p></li></ul>"], tab: ["<p><span", "\t</span></p>"], table: ["<table", "<tbody><tr><td><p>ZZ</p></td></tr></tbody></table>"], cell: ["<table><tbody><tr><td", "<p>ZZ</p></td></tr></tbody></table>"] } as const;

describe("the look of a paragraph, a table or a cell", () => {
  it("comes back from its marker, and from a page that was cleaned, exactly as it was", () => {
    fc.assert(fc.property(anyLook, (one) => {
      expect(BLOCK_LOOK_SCHEMAS[one.kind].safeParse(one.look).success).toBe(true);
      expect(readLookMarker(writeLookMarker(one))).toEqual(one);
      const [open, close] = TAG[one.kind];
      const page = open + ' style="' + lookStyle(one) + '">' + close;
      const cleaned = sanitizeTemplateHtml(page);
      expect(sanitizeTemplateHtml(cleaned)).toBe(cleaned);
      const style = cleaned.split('style="').map((part) => part.split('"')[0]!).find((part) => part.includes("--oak-look"));
      expect(splitLookStyle(style!).look).toEqual(one);
    }), { numRuns: 300 });
  });

  it("is never read from a changed marker, and the CSS beside a marker is always our own", () => {
    for (const marker of ["", "paragraph before=6 before=7", "paragraph  before=6", "paragraph before=6 after=x", "paragraph before=6;color:red", "table left=1 left=2", "cell top=none", "div before=6", "paragraph before=9999", "list form=decimal_stop left=1 hang=1", "list left=1 hang=1 form=decimal_stop", "list left=1 hang=1 form=red_both", "paragraph meets=1_2_0", "paragraph between=single_0.5_1", "cell whole=2", "__proto__ before=1"]) expect(readLookMarker(marker), marker).toBeNull();
    const evil = sanitizeTemplateHtml('<p style="--oak-look:paragraph before=6;margin-top:900pt;position:fixed;background:url(x)">ZZ</p>');
    expect(evil).toContain("margin-top:6pt");
    expect(evil).not.toMatch(/900|position|url/);
    // Without a good marker the CSS a page brings along for spacing and lines is not let through.
    expect(sanitizeTemplateHtml('<p style="--oak-look:paragraph before=x;margin-top:9pt;border-bottom:1pt solid #000">ZZ</p>')).not.toMatch(/margin-top|border|oak-look/);
  });

  it("saving refuses what is not in the lists and limits, and takes what is", () => {
    const doc = (attrs: object, marks?: object[]) => ({ type: "doc", content: [{ type: "paragraph", attrs, content: [{ type: "text", text: "{{custom.signed}}", ...(marks ? { marks } : {}) }] }] }) as TiptapNode;
    expect(findTemplateDocProblem(doc({ look: { before: 6, under: { style: "single", size: 0.5, gap: 1 } } }))).toBeNull();
    for (const look of [{ before: "6pt" }, { before: 6.01 }, { before: 401 }, { style: "color:red" }, { under: { style: "single", size: 0.6, gap: 1 } }, { under: { style: "wave", size: 0.5, gap: 1 } }, { line: { kind: "times", value: 9 } }, "margin:0", []]) {
      expect(findTemplateDocProblem(doc({ look })), JSON.stringify(look)).toMatch(/spacing or a line/);
    }
    expect(findTemplateDocProblem(doc({}, [{ type: FIELD_LOOK, attrs: { date: "dd/MM/yyyy", letterCase: "upper", paragraphs: false } }]))).toBeNull();
    expect(findTemplateDocProblem(doc({}, [{ type: FIELD_LOOK, attrs: { date: "yyyy MMMM dd", letterCase: null, paragraphs: false } }]))).toBeNull();
    for (const attrs of [{ date: "yyyy xx MMMM", letterCase: null, paragraphs: false }, { date: null, letterCase: "lower", paragraphs: false }, { date: null, letterCase: null, paragraphs: false, css: "x" }, {}]) {
      expect(findTemplateDocProblem(doc({}, [{ type: FIELD_LOOK, attrs }])), JSON.stringify(attrs)).toMatch(/A field prints in a way/);
    }
  });

  it("an empty one is not stored, and nothing else is touched", () => {
    const stored = { type: "doc", content: [{ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text: "ZZ" }] }, { type: "paragraph" }, { type: "oakSection", attrs: { id: "a", posts: ["secretary"] } }] };
    const opened = { type: "doc", content: [{ type: "paragraph", attrs: { textAlign: null, look: null }, content: [{ type: "text", text: "ZZ" }] }, { type: "paragraph", attrs: { look: null } }, { type: "oakSection", attrs: { id: "a", posts: ["secretary"], numberStop: null } }] };
    expect(dropEmptyLooks(opened)).toEqual(stored);
  });
});
