import { getSchema } from "@tiptap/core";
import { EditorState } from "@tiptap/pm/state";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { refillLive } from "@/lib/live-doc/refill-live";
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
