import { getSchema } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { refillLive } from "@/lib/live-doc/refill-live";
import { liveSectionRows } from "@/lib/live-doc/sections/live-section-rows";
import { moveLiveSection } from "@/lib/live-doc/sections/move-live-section";
import { switchLiveSection } from "@/lib/live-doc/sections/switch-live-section";
import { makeResolutionCase, resolutionCases } from "../../../tests/helpers/resolution-live-cases";
import { buildEditorExtensions } from "./editor-extensions";
import { liveEditorJson } from "./live-editor-json";
import { putLiveDocument } from "./put-live-document";
import { readLiveEditor } from "./read-live-editor";

const schema = getSchema(buildEditorExtensions({ live: { made: null, onField: () => undefined } }));
const editorOf = ({ doc, state }: LiveDocument) => EditorState.create({ doc: schema.nodeFromJSON({ ...doc, attrs: { ...doc.attrs, live: state } }) });

describe("a document that was read again", () => {
  it("stands on the page as it was read, whichever resolutions were added, moved, switched or taken out and whatever their subject says", () => {
    fc.assert(
      fc.property(resolutionCases, resolutionCases, fc.boolean(), (a, b, wrote) => {
        const before = liveEditorJson(makeResolutionCase(a));
        // Somebody wrote in the first section.
        const mine = wrote ? { ...before, doc: { ...before.doc, content: before.doc.content!.map((node, at) => (at === 0 ? { ...node, content: [...node.content!, ...node.content!] } : node)) } } : before;
        const next = liveEditorJson(refillLive(liveEditorJson(makeResolutionCase(b)), mine)!);
        const state = editorOf(mine);
        expect(readLiveEditor(state.apply(putLiveDocument(state, next, true)).doc)).toEqual(next);
      }),
      { numRuns: 300 },
    );
  });
});

describe("a change somebody makes from the list of sections", () => {
  it("stands on the page as one step, whatever is moved or switched, and the cursor stays with its words", () => {
    fc.assert(
      fc.property(resolutionCases, fc.array(fc.record({ row: fc.nat(8), to: fc.nat(8), move: fc.boolean() }), { minLength: 1, maxLength: 5 }), (given, all) => {
        let state = editorOf(liveEditorJson(makeResolutionCase(given)));
        // At the end of the last section, which always prints.
        state = state.apply(state.tr.setSelection(TextSelection.atEnd(state.doc)));
        const words = state.selection.$from.parent.textContent;
        for (const { row, to, move } of all) {
          const live = readLiveEditor(state.doc);
          const rows = liveSectionRows(live);
          const one = rows[row % rows.length]!;
          const next = move ? moveLiveSection(live, one.id, to % rows.length) : switchLiveSection(live, one.id, !one.on);
          state = state.apply(putLiveDocument(state, next));
          expect(readLiveEditor(state.doc)).toEqual(liveEditorJson(next));
          if (given.people.length > 0) expect(state.selection.$from.parent.textContent).toBe(words);
        }
      }),
      { numRuns: 300 },
    );
  });
});
