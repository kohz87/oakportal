import { Editor, type JSONContent } from "@tiptap/core";
import type { Editor as ReactEditor } from "@tiptap/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { pieceRanges } from "@/components/editor/piece-ranges";
import { removePiece } from "@/components/editor/remove-piece";
import { Button } from "@/components/ui";
import { dropEmptyLooks } from "@/lib/templates/block-look/drop-empty-looks";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { getClauseWordingAction } from "../actions/get-clause-wording-action";
import { ClauseNote } from "./ClauseNote";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const work = vi.hoisted(() => ({ done: Promise.resolve() as Promise<unknown> }));
vi.mock("react", async (original) => ({
  ...(await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots),
  useTransition: () => [false, (run: () => Promise<unknown>) => void (work.done = run())],
}));
vi.mock("../actions/get-clause-wording-action", () => ({ getClauseWordingAction: vi.fn() }));

describe("Make my own copy", () => {
  const para = (text: string) => ({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text }] });
  const section = (id: string, text: string) => ({ type: "oakSection", attrs: newSectionAttrs(id, "Part " + id, "on"), content: [para(text)] });
  const open = () => new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content: [section("a", "ZZ"), section("b", "{{> filing}}")] } as JSONContent });
  const draw = (editor: Editor) => {
    slots.next = 0;
    return ClauseNote({ editor: editor as ReactEditor, sectionId: "b", clause: "filing", label: "Filing" });
  };
  const press = (editor: Editor) => (findElements(draw(editor), (element) => element.type === Button)[0]!.props.onClick as () => void)();
  beforeEach(() => void (slots.values.length = 0));

  it("puts the clause's wording in the section, where it can be edited", async () => {
    vi.mocked(getClauseWordingAction).mockResolvedValue({ doc: { type: "doc", content: [para("ZZ filing text")] } });
    const editor = open();
    press(editor);
    await work.done;
    expect(getClauseWordingAction).toHaveBeenCalledWith("filing");
    expect(dropEmptyLooks(editor.getJSON()).content).toEqual([section("a", "ZZ"), section("b", "ZZ filing text")]);
  });

  it("touches nothing when the section went away while the wording was on its way", async () => {
    vi.mocked(getClauseWordingAction).mockResolvedValue({ doc: { type: "doc", content: [para("ZZ filing text")] } });
    const editor = open();
    press(editor);
    editor.view.dispatch(removePiece(editor.state, pieceRanges(editor.state.doc)[1]!));
    await work.done;
    expect(dropEmptyLooks(editor.getJSON()).content).toEqual([section("a", "ZZ")]);
  });

  it("says why when it is refused, and when the editor cannot hold the wording", async () => {
    const editor = open();
    const said = () => findElements(draw(editor), (element) => element.props.role === "alert")[0]?.props.children;
    vi.mocked(getClauseWordingAction).mockResolvedValueOnce({ error: "This section can't be found in the library any more." });
    press(editor);
    await work.done;
    expect(said()).toBe("This section can't be found in the library any more.");
    vi.mocked(getClauseWordingAction).mockResolvedValueOnce({ doc: { type: "doc", content: [{ type: "video" }] } });
    press(editor);
    await work.done;
    expect(said()).toContain("could not be copied");
    expect(dropEmptyLooks(editor.getJSON()).content![1]).toEqual(section("b", "{{> filing}}"));
  });
});
