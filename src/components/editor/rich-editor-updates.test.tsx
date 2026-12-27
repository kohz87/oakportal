import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Editor, type JSONContent } from "@tiptap/core";
import { describe, expect, it, vi } from "vitest";
import { buildEditorExtensions } from "./editor-extensions";
import { RichEditor } from "./RichEditor";

// There is no DOM here: useEditor is replaced to catch the options RichEditor passes, and a real editor without a page runs them.
const caught = vi.hoisted(() => ({ options: null as unknown }));
vi.mock("@tiptap/react", () => ({
  EditorContent: () => null,
  useEditor: (options: unknown) => {
    caught.options = options;
    return null;
  },
}));

describe("RichEditor reports only changes the person made", () => {
  const paragraph = { type: "paragraph", content: [{ type: "text", text: "ZZ UX TEST" }] };
  const table = { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [paragraph] }] }] };

  it("stays quiet when a first focus adds an empty line after a table, and reports the next typed text with that line", () => {
    const onChange = vi.fn<(json: JSONContent) => void>();
    renderToStaticMarkup(createElement(RichEditor, { initialJson: { type: "doc", content: [table] }, onChange, sections: [], onLibrary: vi.fn(), say: vi.fn(), side: () => null, paper: { pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 } }, canEdit: true, specs: [], onReady: vi.fn() }));
    const { onUpdate } = caught.options as { onUpdate: NonNullable<ConstructorParameters<typeof Editor>[0]>["onUpdate"] };
    const editor = new Editor({ element: null, extensions: buildEditorExtensions(), content: { type: "doc", content: [table] }, onUpdate });
    // An editor without a page has no plugins yet; the one that adds the last line is among them.
    editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));

    editor.view.dispatch(editor.state.tr.setMeta("focus", { event: null }));
    expect(editor.state.doc.lastChild?.type.name).toBe("paragraph");
    expect(onChange).not.toHaveBeenCalled();

    editor.view.dispatch(editor.state.tr.insertText("typed ", 4));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![0].content?.map((node) => node.type)).toEqual(["table", "paragraph"]);
  });
});
