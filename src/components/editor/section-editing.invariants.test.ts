import { Editor, getSchema, type JSONContent } from "@tiptap/core";
import { TextSelection, type Transaction } from "@tiptap/pm/state";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { listRefs } from "@/lib/templates/sections/list-refs";
import { dropEmptyLooks } from "@/lib/templates/block-look/drop-empty-looks";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { groupAttrs } from "@/lib/templates/sections/parts/group-attrs";
import { setGroupAttrs } from "@/lib/templates/sections/parts/set-group-attrs";
import { splitRepeated } from "@/lib/templates/sections/parts/split-repeated";
import { TEMPLATE_MARK_TYPES, TEMPLATE_NODE_TYPES } from "@/lib/templates/sections/template-node-types";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { buildEditorExtensions } from "./editor-extensions";
import { changeSection } from "./change-section";
import { insertSections } from "./insert-sections";
import { moveSection } from "./move-section";
import { pieceRanges } from "./piece-ranges";
import { pieceRows } from "./piece-rows";
import { setSection } from "./set-section";
import { readSectionAttrs } from "./read-section-attrs";
import { removeSection } from "./remove-section";
import { replaceSection } from "./replace-section";
import { sectionDecorations } from "./section-decorations";
import { SECTION_VIEW } from "./section-view";
import { templateNumbers } from "./template-numbers";
import { writeSection } from "./write-section";

const para = (value: string): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text: value }] });
const ref = (sectionId: string): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "oakRef", attrs: { sectionId } }] });
const section = (id: string, ...content: TiptapNode[]): SectionNode => ({ type: "oakSection", attrs: newSectionAttrs(id, "Part " + id, "on"), content });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", attrs: { page: null, margins: null, emptyDetails: null, fields: null }, content });

// There is no page here: an editor without one gets its plugins by hand.
function open(content: TiptapNode): Editor {
  const editor = new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: content as JSONContent });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
}
// As it is stored: without the empty look the editor writes on every paragraph.
const json = (editor: Editor) => dropEmptyLooks(editor.getJSON() as TiptapNode);
const ids = (editor: Editor) => pieceRanges(editor.state.doc).map((piece) => piece.attrs?.id ?? null);
const run = (editor: Editor, tr: Transaction | null) => tr && editor.view.dispatch(tr);
const at = (editor: Editor, index: number) => pieceRanges(editor.state.doc)[index]!;
const words = (node: TiptapNode): string[] => (node.type === "text" ? [node.text ?? ""] : (node.content ?? []).flatMap(words));

describe("the template editor's sections", () => {
  it("makes exactly the nodes and marks the server accepts", () => {
    const schema = getSchema(buildEditorExtensions({ sections: true }));
    expect(new Set(Object.keys(schema.nodes))).toEqual(TEMPLATE_NODE_TYPES);
    expect(new Set(Object.keys(schema.marks))).toEqual(TEMPLATE_MARK_TYPES);
    for (const options of [{}, { documentMode: true }]) expect(getSchema(buildEditorExtensions(options)).nodes.oakSection).toBeUndefined();
  });

  it("opens a stored template and gives the same JSON back", () => {
    for (const stored of [doc(section("a", para("ZZ one"), ref("a")), section("b", para("ZZ two"))), doc(para("ZZ plain")), doc(para("ZZ loose"), section("a", para("ZZ one")))]) {
      expect(json(open(stored))).toEqual(stored);
    }
  });

  // One change made from the list or in the paper. Which section it is about, and where it goes, is counted over those that are there.
  const step = fc.record({ do: fc.constantFrom("add", "link", "move", "switch", "lock", "number", "remove", "write", "own", "save", "split", "type", "copy", "cross", "group", "each", "once"), at: fc.nat(9), to: fc.nat(9) });
  const numbered = (node: SectionNode, use: SectionNode["attrs"]["use"], isNumbered: boolean, repeat: SectionNode["attrs"]["repeat"] = null): SectionNode => ({ ...node, attrs: { ...node.attrs, use, repeat, numbered: isNumbered, ...(isNumbered ? { numberStop: true } : {}) } });
  const starts = (onlyLinks: boolean) => fc.array(fc.record({ use: fc.constantFrom("required", "on", "off"), isNumbered: fc.boolean(), isLink: fc.boolean(), isOnlyLink: fc.constantFrom(false, onlyLinks) }), { maxLength: 6 }).map((all) =>
    all.length === 0 ? doc({ type: "paragraph", attrs: { textAlign: null } }) : doc(...all.map(({ use, isNumbered, isLink, isOnlyLink }, i) => numbered(section("s" + i, ...(isLink && isOnlyLink ? [] : [para("HEAD s" + i)]), isLink ? para("{{> zz_lib}}") : para("ZZ words " + i)), use, isNumbered))),
  );
  const start = starts(true);
  let made = 0;
  const change = (editor: Editor, one: { do: string; at: number; to: number }) => {
    const { state } = editor;
    const pieces = pieceRows(state.doc).map(([head]) => head);
    const id = "n" + ++made;
    if (one.do === "add") return run(editor, insertSections(state, [section(id, para("HEAD " + id))], one.to % (pieces.length + 1)));
    if (one.do === "link") return run(editor, insertSections(state, [section(id, para("HEAD " + id), para("{{> zz_lib}}")), section(id + "x", para("HEAD " + id + "x"))], one.to % (pieces.length + 1)));
    // A numbered heading with what prints for each person under it.
    if (one.do === "group") return run(editor, insertSections(state, splitRepeated(numbered(section(id, para("HEAD " + id), para("ZZ for each " + id)), "on", true, "directors"), 1), one.to % (pieces.length + 1)));
    const piece = pieces[one.at % Math.max(1, pieces.length)];
    if (!piece?.attrs) return;
    const own = piece.attrs.id;
    if (one.do === "move") run(editor, moveSection(state, own, one.to % pieces.length));
    if (one.do === "switch" && piece.attrs.use !== "required") run(editor, changeSection(state, own, { use: piece.attrs.use === "off" ? "on" : "off" }));
    if (one.do === "each" || one.do === "once") {
      const row = pieceRows(state.doc).find(([head]) => head.attrs.id === own)!;
      const nodes = row.map(({ from }) => dropEmptyLooks(state.doc.nodeAt(from)!.toJSON() as SectionNode)) as [SectionNode, ...SectionNode[]];
      const now = groupAttrs(nodes.map(({ attrs }) => attrs) as [SectionNode["attrs"], ...SectionNode["attrs"][]]);
      run(editor, setSection(state, own, setGroupAttrs(nodes, { ...now, repeat: one.do === "each" ? "directors" : null })));
    }
    if (one.do === "lock") run(editor, changeSection(state, own, { use: "required", title: "ZZ locked" }));
    if (one.do === "number") run(editor, changeSection(state, own, { numbered: !piece.attrs.numbered, numberStop: true }));
    if (one.do === "remove") run(editor, removeSection(state, own));
    if (one.do === "write") run(editor, writeSection(state, own, [para("HEAD " + own), para("ZZ own copy")]));
    // What "Make its own copy" and "Save to library" do: a line of the library makes room for words, and words for a line. Each must have changed something.
    if (one.do === "own" || one.do === "save") {
      const was = editor.state.doc;
      run(editor, writeSection(state, own, one.do === "own" ? [para("HEAD " + own), para("ZZ copy " + id)] : [para("{{> zz_lib}}")]));
      if (one.do === "own" || state.doc.nodeAt(piece.from)!.textContent !== "{{> zz_lib}}") expect(editor.state.doc.eq(was), one.do).toBe(false);
    }
    if (one.do === "split") run(editor, replaceSection(state, own, [section(own, para("HEAD " + own)), section(id, para("HEAD " + id))]));
    if (one.do === "type") run(editor, state.tr.insertText("x", piece.from + 2));
    if (one.do === "copy") run(editor, state.tr.insert(piece.from, state.doc.slice(piece.from, piece.to).content));
    // From the middle of this section to the middle of the last, deleted. It takes no part of a line that follows the library.
    if (one.do === "cross") run(editor, state.tr.delete(piece.from + 3, Math.max(piece.from + 3, state.doc.content.size - 3)));
  };

  it("whatever is done, the template can be saved, everything that prints is in the list, and its lines of the library stay whole", () => {
    fc.assert(fc.property(start, fc.array(step, { maxLength: 12 }), (stored, steps) => {
      const editor = open(stored);
      for (const one of steps) {
        change(editor, one);
        const now = json(editor);
        expect(findTemplateDocProblem(now)).toBeNull();
        editor.state.doc.check();
        expect(new Set(ids(editor)).size).toBe(ids(editor).length);
        // What stands under a heading follows it at once, and starts as it does.
        if (!steps.some(({ do: what }) => what === "copy" || what === "cross")) expect(pieceRows(editor.state.doc).flat().map(({ attrs }) => attrs.id)).toEqual(ids(editor).filter((id) => id !== null));
        for (const [head, ...parts] of pieceRows(editor.state.doc)) for (const { attrs } of parts) expect(attrs.use).toBe(head.attrs.use);
        if (editor.state.doc.textContent.trim() !== "") expect(ids(editor)).not.toContain(null);
        for (const line of words(now).filter((text) => text.includes("{{") || text.includes("zz_lib"))) expect(line).toBe("{{> zz_lib}}");
      }
    }), { numRuns: 200 });
  });

  it("any list of changes undone gives back the same text, and done again the text it had", () => {
    fc.assert(fc.property(start, fc.array(step, { minLength: 1, maxLength: 12 }), (stored, steps) => {
      const editor = open(stored);
      const before = json(editor);
      for (const one of steps) change(editor, one);
      const after = json(editor);
      let undone = 0;
      // An undo that is refused would answer yes for ever.
      while (undone <= 40 && editor.commands.undo()) undone++;
      expect(undone).toBeLessThanOrEqual(40);
      expect(json(editor)).toEqual(before);
      for (; undone > 0; undone--) editor.commands.redo();
      expect(json(editor)).toEqual(after);
    }), { numRuns: 200 });
  });

  it("each change of the list is one step back, also right after typing", () => {
    const editor = open(doc(section("a", para("ZZ 1")), section("b", para("ZZ 2"))));
    run(editor, editor.state.tr.insertText("x", 3));
    run(editor, moveSection(editor.state, "a", 1));
    run(editor, changeSection(editor.state, "b", { use: "off" }));
    editor.commands.undo();
    expect(at(editor, 0).attrs?.use).toBe("on");
    expect(ids(editor)).toEqual(["b", "a"]);
    editor.commands.undo();
    expect(ids(editor)).toEqual(["a", "b"]);
    expect(words(json(editor))[0]).toContain("x");
  });

  it("in any order and with any switches the numbers run from 1 to n over what prints, on the paper as in print, and what is always on always prints", () => {
    // Each section has its head here: by it, it is found in print.
    fc.assert(fc.property(starts(false), fc.array(step, { maxLength: 8 }), (stored, steps) => {
      const editor = open(stored);
      for (const one of steps.filter(({ do: what }) => !["type", "cross", "copy", "write", "own", "save", "group", "each", "once"].includes(what))) change(editor, one);
      const wording = new Map([["zz_lib", doc(para("ZZ library"))]]);
      const attrs = pieceRanges(editor.state.doc).flatMap((piece) => (piece.attrs ? [piece.attrs] : []));
      const { sections } = templateNumbers(editor.state.doc, wording);
      const html = renderTemplateBody(json(editor), {}, wording, "preview");
      const on = attrs.filter((one) => one.use !== "off");
      const counted = on.filter((one) => one.numbered);
      expect(counted.map((one) => sections.get(one.id))).toEqual(counted.map((_one, i) => String(i + 1)));
      expect(attrs.filter((one) => sections.has(one.id)).map((one) => one.id)).toEqual(counted.map((one) => one.id));
      // What prints: the heads of the sections that are on, in the order of the list, each numbered one behind its number.
      const heads = [...html.matchAll(/HEAD (\w+)/g)].map((found) => found[1]);
      expect(heads).toEqual(on.map((one) => words(json(editor).content!.find((node) => node.attrs?.id === one.id)!)[0]!.slice(5)));
      expect([...html.matchAll(/>(\d+)\.&nbsp;/g)].map((found) => found[1])).toEqual(counted.map((_one, i) => String(i + 1)));
    }), { numRuns: 200 });
  });

  it("wording that follows the library can't be changed or joined with other words, and says so; taken out whole it goes", () => {
    let told = 0;
    const editor = new Editor({ element: null, extensions: buildEditorExtensions({ sections: { onLinked: () => void told++ } }), content: doc(section("a", para("ZZ 1"), para("{{> zz_lib}}"), para("ZZ 2"))) as JSONContent });
    editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
    const before = json(editor);
    const size = para("ZZ 1").content![0]!.text!.length + 3;
    const { from, to } = { from: size, to: size + 14 };
    expect(editor.state.doc.textBetween(from, to)).toBe("{{> zz_lib}}");
    for (const tr of [editor.state.tr.insertText("x", from + 4), editor.state.tr.delete(from - 2, from + 3), editor.state.tr.join(from), editor.state.tr.split(from + 5)]) run(editor, tr);
    expect(json(editor)).toEqual(before);
    expect(told).toBe(4);
    run(editor, editor.state.tr.delete(from, to));
    expect(words(json(editor))).toEqual(["ZZ 1", "ZZ 2"]);
    expect(told).toBe(4);
  });

  it("a line that follows the library makes room for words of its own, and undo and redo give each back", () => {
    const editor = open(doc(section("a", para("{{> zz_lib}}")), section("b", para("ZZ 2"))));
    run(editor, writeSection(editor.state, "a", [para("ZZ copied"), para("ZZ more")]));
    expect(words(json(editor))).toEqual(["ZZ copied", "ZZ more", "ZZ 2"]);
    editor.commands.undo();
    expect(words(json(editor))).toEqual(["{{> zz_lib}}", "ZZ 2"]);
    editor.commands.redo();
    expect(words(json(editor))).toEqual(["ZZ copied", "ZZ more", "ZZ 2"]);
    run(editor, writeSection(editor.state, "a", [para("{{> zz_lib}}")]));
    editor.commands.undo();
    expect(words(json(editor))).toEqual(["ZZ copied", "ZZ more", "ZZ 2"]);
  });

  it("a section moves to the very place of the list it is given", () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 7 }), fc.nat(6), fc.nat(6), (count, from, to) => {
      const all = Array.from({ length: count }, (_, i) => "s" + i);
      const editor = open(doc(...all.map((id) => section(id, para("ZZ " + id)))));
      const [was, index] = [from % count, to % count];
      run(editor, moveSection(editor.state, "s" + was, index));
      const left = all.filter((_, i) => i !== was);
      expect(ids(editor)).toEqual([...left.slice(0, index), "s" + was, ...left.slice(index)]);
    }));
  });

  it("text that comes to stand between the sections gets a section of its own that is always on; an empty line there goes", () => {
    const editor = open(doc(section("a", para("ZZ 1")), section("b", para("ZZ 2"))));
    run(editor, editor.state.tr.insert(at(editor, 1).from, editor.schema.nodeFromJSON(para("ZZ pasted between. More."))));
    expect(pieceRanges(editor.state.doc).map(({ attrs }) => [attrs?.title, attrs?.use])).toEqual([["Part a", "on"], ["ZZ pasted between. More.", "required"], ["Part b", "on"]]);
    run(editor, editor.state.tr.insert(0, editor.schema.nodes.paragraph!.create()));
    expect(ids(editor)).toHaveLength(3);
  });

  it("one that is switched off is not chosen any more, one just added is, and the last one removed leaves an empty template", () => {
    const editor = open(doc(section("a", para("ZZ 1"))));
    const chosen = () => SECTION_VIEW.getState(editor.state)!.chosen;
    run(editor, insertSections(editor.state, [section("b", para("ZZ 2"))], 1));
    expect(chosen()).toBe("b");
    run(editor, changeSection(editor.state, "b", { use: "off" }));
    expect(chosen()).toBeNull();
    run(editor, removeSection(editor.state, "b"));
    run(editor, removeSection(editor.state, "a"));
    expect(json(editor).content).toHaveLength(1);
    expect(words(json(editor))).toEqual([]);
    run(editor, insertSections(editor.state, [section("c", para("ZZ 3"))], 0));
    expect(ids(editor)).toEqual(["c"]);
  });

  it("a pasted copy gets a new id, before or after the original, and its own references follow it", () => {
    for (const place of ["from", "to"] as const) {
      const editor = open(doc(section("a", ref("a"), ref("b")), section("b", ref("a"))));
      const { from, to } = at(editor, 0);
      run(editor, editor.state.tr.insert(at(editor, 0)[place], editor.state.doc.slice(from, to).content));
      const [first, second, last] = ids(editor);
      expect(last).toBe("b");
      expect([first, second]).toContain("a");
      const copy = place === "from" ? first! : second!;
      expect(copy).not.toBe("a");
      const [one, two, three] = json(editor).content!;
      const [original, pasted] = place === "from" ? [two!, one!] : [one!, two!];
      expect(listRefs(original)).toEqual(["a", "b"]);
      expect(listRefs(pasted)).toEqual([copy, "b"]);
      expect(listRefs(three!)).toEqual(["a"]);
    }
  });

  it("cutting a section and pasting it back keeps its id", () => {
    const editor = open(doc(section("a", para("ZZ 1")), section("b", para("ZZ 2"))));
    const { from, to } = at(editor, 0);
    const cut = editor.state.doc.slice(from, to).content;
    run(editor, editor.state.tr.delete(from, to));
    run(editor, editor.state.tr.insert(editor.state.doc.content.size, cut));
    expect(ids(editor)).toEqual(["b", "a"]);
  });

  it("pasting sections into a section never puts one inside another", () => {
    const editor = open(doc(section("a", para("ZZ 1")), section("b", para("ZZ 2"))));
    const slice = editor.state.doc.slice(0, editor.state.doc.content.size);
    run(editor, editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(at(editor, 1).from + 1))));
    run(editor, editor.state.tr.replaceSelection(slice));
    expect(findTemplateDocProblem(json(editor))).toBeNull();
    expect(words(json(editor)).join(" ")).toMatch(/ZZ 1.*ZZ 1/);
  });

  it("an empty last line is not added outside the sections", () => {
    const editor = open(doc(section("a", para("ZZ 1"))));
    run(editor, editor.state.tr.insertText("x", 3));
    expect(ids(editor)).toEqual(["a"]);
  });

  it("shows a reference's section by name and marks one that was deleted", () => {
    const editor = open(doc(section("a", ref("b")), section("b", para("ZZ"))));
    const labels = () => sectionDecorations(editor.state).find().map((one) => (one as unknown as { type: { attrs: Record<string, string> } }).type.attrs);
    expect(labels()).toContainEqual({ "data-label": "Part b" });
    run(editor, changeSection(editor.state, "b", { title: "Fees" }));
    expect(labels()).toContainEqual({ "data-label": "Fees" });
    run(editor, removeSection(editor.state, "b"));
    expect(labels()).toContainEqual({ "data-label": "deleted section", class: "tpl-ref-gone" });
  });

  it("a section and a reference copied to the clipboard come back with the same attributes", () => {
    const schema = getSchema(buildEditorExtensions({ sections: true }));
    for (const [name, attrs] of [["oakSection", { ...newSectionAttrs("a", "ZZ <b>", "off"), rule: { field: "nominee", op: "equals", value: "Yes" }, posts: null, numberStop: null, partOf: null }], ["oakSection", { ...newSectionAttrs("a", "ZZ", "off"), repeat: "officers", posts: ["secretary"], numberStop: true, partOf: "b" }], ["oakRef", { sectionId: "a" }]] as const) {
      const type = schema.nodes[name]!;
      const [tag, written] = type.spec.toDOM!(type.create(attrs)) as unknown as [string, Record<string, string>];
      const rule = type.spec.parseDOM![0] as { tag: string; getAttrs: (element: unknown) => unknown };
      expect(rule.tag.startsWith(tag + "[")).toBe(true);
      expect(rule.getAttrs({ getAttribute: (key: string) => written[key] ?? null })).toEqual(attrs);
    }
  });

  it("reads pasted settings back exactly, and refuses made-up ones", () => {
    const attrs = newSectionAttrs("a", 'Fees "x" <b>', "off");
    expect(readSectionAttrs(JSON.stringify(attrs))).toEqual(attrs);
    for (const bad of [null, "", "{", "{}", JSON.stringify({ ...attrs, onclick: "x" })]) expect(readSectionAttrs(bad)).toBe(false);
  });
});
