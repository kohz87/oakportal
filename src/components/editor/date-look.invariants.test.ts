import { getSchema } from "@tiptap/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { FIELD_DATE_PATTERNS } from "@/lib/templates/field-look/date-patterns";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { formatDayKey } from "@/lib/time/format-day-key";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { buildEditorExtensions } from "./editor-extensions";
import { liveDecorations } from "./live-decorations";
import { liveEditorJson } from "./live-editor-json";

const schema = getSchema(buildEditorExtensions({ live: { made: null, onField: () => undefined } }));
// A mark as it is stored: some were written with their pattern alone (a converted template, an older editor), and the editor fills in the rest.
const look = (date: string, whole: boolean) => ({ type: "fieldLook", attrs: whole ? { date, letterCase: null, paragraphs: false } : { date } });
const sentence = (parts: { pattern: string; whole: boolean }[]): TiptapNode => ({
  type: "doc",
  content: [{ type: "oakSection", attrs: newSectionAttrs("dated", "ZZ Dated", "required"), content: [{ type: "paragraph", content: [{ type: "text", text: "Dated this" }, ...parts.flatMap(({ pattern, whole }) => [{ type: "text", text: " | " }, { type: "text", text: "{{resolution.date}}", marks: [look(pattern, whole)] }])] }] }],
});
const text = (html: string) => html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();

describe("a date in a document", () => {
  it("shows as it prints, in the look of each of its places, however it was typed and stored", () => {
    const day = fc.date({ min: new Date("1990-01-01T00:00:00Z"), max: new Date("2090-12-31T00:00:00Z"), noInvalidDate: true }).map((date) => date.toISOString().slice(0, 10));
    fc.assert(
      fc.property(fc.array(fc.record({ pattern: fc.constantFrom(...FIELD_DATE_PATTERNS), whole: fc.boolean() }), { minLength: 1, maxLength: 4 }), day, (parts, iso) => {
        const live = makeLiveExample(sentence(parts), { resolution: { date: formatDayKey(iso) } });
        const right = "Dated this" + parts.map(({ pattern }) => " | " + formatPatternDate(iso, pattern)).join("");
        const drawn = liveDecorations(schema.nodeFromJSON({ ...live.doc, attrs: { ...live.doc.attrs, live: live.state } }), null)
          .find()
          .flatMap(({ from, spec }) => ("fieldText" in spec ? [{ from, text: spec.fieldText as string }] : []))
          .sort((a, b) => a.from - b.from);
        expect("Dated this" + drawn.map((one) => " | " + one.text).join("")).toBe(right);
        expect(text(renderLiveHtml(live))).toBe(right);
        // As the page hands it back when the documents are made.
        expect(text(renderLiveHtml(liveEditorJson(live)))).toBe(right);
      }),
      { numRuns: 300 },
    );
  });
});
