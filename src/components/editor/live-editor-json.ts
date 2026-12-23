import { getSchema } from "@tiptap/core";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { buildEditorExtensions } from "./editor-extensions";
import { readLiveEditor } from "./read-live-editor";

let schema: ReturnType<typeof getSchema> | null = null;

// A live document as the editor would hand it back untouched. The editor fills in what a stored text leaves out, so two documents are compared only in this form.
export function liveEditorJson({ doc, state }: LiveDocument): LiveDocument {
  schema ??= getSchema(buildEditorExtensions({ live: { made: null, onField: () => undefined } }));
  return readLiveEditor(schema.nodeFromJSON({ ...doc, attrs: { ...doc.attrs, live: state } }));
}
