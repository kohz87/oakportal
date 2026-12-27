import { Editor, type JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { answerMark } from "@/app/(staff)/documents/_live/_lib/answer-mark";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { buildEditorExtensions } from "./editor-extensions";
import { LIVE_PROBLEMS } from "./live-problems";

const LIST = "repeat.directors";
const START = makeLiveExample({ type: "doc", content: [
  { type: "oakSection", attrs: newSectionAttrs("top", "ZZ Top", "on"), content: [{ type: "paragraph", content: [{ type: "text", text: "On {{zz_day}} at {{zz_place}} for {{zz_blank}}" }] }] },
  { type: "oakSection", attrs: { ...newSectionAttrs("each", "ZZ Each", "on"), repeat: "directors" }, content: [{ type: "paragraph", content: [{ type: "text", text: "{{director.name}} {{item.zz_part}}" }] }] },
] }, { zz_day: "ZZ soon", zz_place: "ZZ here", [LIST]: ["a", "b"].map((key) => ({ key, values: { "director.name": "ZZ " + key, "item.zz_part": "ZZ many" } })) });

describe("a value that can't be used, in a document that is not made yet", () => {
  it("is orange on the paper with why, as a blank is, and nothing else is, until it is put right", () => {
    const editor = new Editor({ element: null, extensions: buildEditorExtensions({ live: { made: null, onField: () => undefined } }), content: { ...START.doc, attrs: { live: START.state } } as JSONContent });
    editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
    const plugin = editor.state.plugins.find((one) => one.spec.key === LIVE_PROBLEMS)!;
    const shown = () => {
      const set = plugin.props.decorations!.call(plugin, editor.state) as unknown as { find: () => { from: number; type: { attrs: Record<string, string> } }[] } | null;
      return (set?.find() ?? []).map(({ from, type }) => [editor.state.doc.nodeAt(from)!.attrs.key as string, type.attrs.class, type.attrs.title]);
    };
    const tell = (problems: Record<string, string>) => editor.view.dispatch(editor.state.tr.setMeta(LIVE_PROBLEMS, problems));
    expect(shown()).toEqual([]);
    const before = editor.state.doc;
    tell({ zz_day: "Enter a date.", zz_blank: "ZZ", [[LIST, "b", "zz_part"].join("\n")]: "Enter a number.", [LIST]: "ZZ", constructor: "ZZ" });
    expect(shown()).toEqual([["zz_day", "oak-field-blank", "Enter a date."], ["item.zz_part", "oak-field-blank", "Enter a number."]]);
    expect(editor.state.doc).toBe(before);
    tell({});
    expect(shown()).toEqual([]);
  });

  it("is open beside the paper too", () => {
    expect(answerMark(new Set(), "zz_day", "ZZ soon", "Enter a date.")).toBe("open");
    expect(answerMark(new Set(), "zz_day", "1 May 2027")).toBe("filled");
  });
});
