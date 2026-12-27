import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { hasOwnWording } from "../has-own-wording";
import { refillLive } from "../refill-live";
import { renderLiveHtml } from "../render-live-html";
import { unprintableKept } from "./unprintable-kept";
import { withNewWords } from "./with-new-words";

const IDS = ["a", "b", "c", "d"];
const text = (of: string): TiptapNode => ({ type: "doc", content: IDS.map((id) => ({ type: "oakSection", attrs: newSectionAttrs(id, "ZZ " + id, "on"), content: [{ type: "paragraph", content: [{ type: "text", text: of + " words of " + id + "." }] }] })) });

describe("a document taken over to the text its template has now", () => {
  it("says the new words in every section nobody wrote in, and keeps every section somebody did", () => {
    fc.assert(
      fc.property(fc.subarray(IDS), (written) => {
        const [made, fresh] = [makeLiveExample(text("Old"), {}), makeLiveExample(text("New"), {})];
        const doc = { ...made.doc, content: made.doc.content!.map((block) => (written.includes(block.attrs?.id as string) ? { ...block, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ mine in " + (block.attrs!.id as string) + "." }] }] } : block)) } as typeof made.doc;
        const next = refillLive(fresh, withNewWords(made, { ...made, doc }, fresh))!;
        const html = renderLiveHtml(next);
        for (const id of IDS) expect(html).toContain(written.includes(id) ? "ZZ mine in " + id + "." : "New words of " + id + ".");
        expect(html).not.toContain("Old words");
        expect(hasOwnWording(fresh, next)).toBe(written.length > 0);
      }),
    );
  });

  it("names every section that somebody wrote in and that holds a bad place its newer text has not, on or off, and no other", () => {
    fc.assert(
      fc.property(fc.subarray(IDS), fc.subarray(IDS), fc.subarray(IDS), fc.constantFrom("[missing section: zz-inner]", "{{> zz-inner}}"), (written, bad, off, code) => {
        const withCode = (doc: TiptapNode, more: (id: string) => string) => ({ ...doc, content: doc.content!.map((block) => ({ ...block, content: [...block.content!, { type: "paragraph", content: [{ type: "text", text: "ZZ see " + more(block.attrs!.id as string) }, { type: "text", marks: [{ type: "bold" }], text: "!" }] }] })) });
        const old = withCode(text("Old"), (id) => (bad.includes(id) ? code : "it"));
        const ticks = Object.fromEntries(off.map((id) => [id, false]));
        const [made, fresh] = [makeLiveExample(old, {}, { ticks }), makeLiveExample(text("New"), {}, { ticks })];
        const typed = <T extends { attrs?: unknown; content?: unknown[] }>(block: T): T => (written.includes((block.attrs as { id: string }).id) ? { ...block, content: [...block.content!, { type: "paragraph", content: [{ type: "text", text: "ZZ mine" }] }] } : block);
        const mine = {
          doc: { ...made.doc, content: made.doc.content!.map((block) => typed(block)) } as typeof made.doc,
          state: { ...made.state, sections: Object.fromEntries(Object.entries(made.state.sections).map(([id, one]) => [id, one.parked ? { ...one, parked: typed(one.parked) } : one])) } as typeof made.state,
        };
        expect(unprintableKept(withNewWords(made, mine, fresh), fresh)).toEqual(IDS.filter((id) => written.includes(id) && bad.includes(id)).map((id) => "ZZ " + id));
        // Against the text it was made from nothing is worse than it was.
        expect(unprintableKept(withNewWords(made, mine, made), made)).toEqual([]);
      }),
      { numRuns: 300 },
    );
  });
});
