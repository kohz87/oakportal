import { isTag, isText, type ChildNode, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { decodeXmlText } from "@/lib/templates/oak-doc/decode-xml-text";
import { elementText } from "@/lib/templates/oak-doc/element-text";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { FIELD_LOOK, type FieldLook } from "@/lib/templates/field-look/field-look-types";
import { OAK_TAB } from "@/lib/templates/tabs/tab-html";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import type { TiptapMark, TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { Converter, Scope } from "./convert-types";
import { convertedKey } from "./converted-key";
import { enterControl } from "./enter-control";
import { fieldToken } from "./field-token";
import { isSlotTag } from "./is-slot-tag";
import { isStructureTag } from "./is-structure-tag";
import { joinLooks } from "./join-looks";
import { letterMarks } from "./letter-marks";
import { notePlainLooks } from "./note-plain-looks";
import { noteTab } from "./note-tab";
import { noteWordPart } from "./note-word-part";
import { runMarks } from "./run-marks";

export type WordInline = { nodes: TiptapNode[]; breakBefore: boolean; breakAfter: boolean };

// The text of one Word paragraph as the editor's text: marks, fonts, sizes, links and line breaks kept, a field as its {{key}}. Page breaks come back
// beside it. What the editor has no place for goes in the report.
export function wordInline(cx: Converter, children: readonly ChildNode[], scope: Scope, inherited: ReadonlySet<string>): WordInline {
  const out: WordInline = { nodes: [], breakBefore: false, breakAfter: false };
  // The last typed letter, to keep braces typed as text from reading as a field.
  let last = "";
  let hidden = false;
  const push = (text: string, marks: ReadonlySet<string>, href: string | null, look: FieldLook | null = null) => {
    if (text === "") return;
    if (out.breakAfter && text.trim() !== "") {
      addNote(cx, "missing", "page-break", "A page break in the middle of this text is gone.");
      out.breakAfter = false;
    }
    const list: TiptapMark[] = [...letterMarks(cx, marks), ...["bold", "italic", "underline", "strike"].filter((mark) => marks.has(mark)).map((type) => ({ type }))];
    if (href) list.push({ type: "link", attrs: { href } });
    if (look) list.push({ type: FIELD_LOOK, attrs: look });
    const previous = out.nodes.at(-1);
    if (previous?.type === "text" && JSON.stringify(previous.marks ?? []) === JSON.stringify(list)) previous.text += text;
    else out.nodes.push({ type: "text", text, ...(list.length > 0 ? { marks: list } : {}) });
  };
  const type = (raw: string, marks: ReadonlySet<string>, href: string | null) => {
    if (marks.has("vanish")) {
      hidden = true;
      return addNote(cx, "missing", "hidden-text", "Hidden text was left out.");
    }
    notePlainLooks(cx, marks, raw);
    if (marks.has("smallcaps") && !marks.has("caps") && /\p{Ll}/u.test(raw)) addNote(cx, "changed", "small-capitals", "Small capitals print as full capitals.");
    let text = "";
    for (const letter of marks.has("caps") || marks.has("smallcaps") ? raw.toLocaleUpperCase("en-SG") : raw) {
      if (letter === "{" && last === "{") {
        text += " ";
        addNote(cx, "changed", "braces", "Double braces typed as text have a space between them now, so they are not read as a field.");
      }
      text += letter;
      last = letter;
    }
    push(text, marks, href);
  };
  const token = (sdt: Element, marks: ReadonlySet<string>, href: string | null): boolean => {
    if (findDescendants(sdt, "w:t").length === 0) return false;
    if (marks.has("vanish")) {
      const tag = sdtPropertyVal(sdt, "tag");
      hidden = true;
      cx.accounted.add(sdt);
      addNote(cx, "missing", "hidden-field", "The hidden field “" + ruleFieldLabel(convertedKey(tag)) + "” was left out.", tag);
      return true;
    }
    const found = fieldToken(cx, sdt, scope, marks.has("caps") || marks.has("smallcaps"));
    if (found === null) return false;
    if (marks.has("smallcaps") && !marks.has("caps")) addNote(cx, "changed", "small-capitals", "Small capitals print as full capitals.");
    notePlainLooks(cx, marks, found.text);
    // One that is left out is in the report.
    if (found.text === "") hidden = true;
    push(found.text, marks, href, found.look);
    last = "";
    return true;
  };
  const styled = (properties: Element | undefined, base: ReadonlySet<string>) => runMarks(properties, joinLooks(base, cx.styles.get(childNamed(properties, "w:rStyle")?.attribs["w:val"] ?? "")?.marks ?? new Set()));
  const run = (element: Element, base: ReadonlySet<string>, href: string | null) => {
    const properties = childNamed(element, "w:rPr");
    const marks = styled(properties, base);
    for (const child of element.children.filter(isTag)) {
      if (child.name === "w:t") type(decodeXmlText(child.children.filter(isText).map((text) => text.data).join("")), marks, href);
      else if (child.name === "w:ptab") {
        noteTab(cx, "place");
        push(" ", marks, href);
      } else if (child.name === "w:tab") {
        // A hidden one takes no place.
        if (marks.has("vanish")) continue;
        notePlainLooks(cx, marks, " ");
        // Its lines are drawn in the letters of its place.
        const drawn = ["underline", "strike"].filter((mark) => marks.has(mark)).map((type) => ({ type }));
        out.nodes.push({ type: OAK_TAB, ...(drawn.length > 0 ? { marks: [...letterMarks(cx, marks), ...drawn] } : {}) });
        last = "";
      }
      else if (child.name === "w:noBreakHyphen") type("-", marks, href);
      else if (child.name === "w:cr" || (child.name === "w:br" && !child.attribs["w:type"]) || child.attribs["w:type"] === "textWrapping") {
        out.nodes.push({ type: "hardBreak" });
        last = "";
      } else if (child.name === "w:br" && child.attribs["w:type"] === "page") {
        if (out.nodes.every((node) => node.type === OAK_TAB || (node.type === "text" && node.text?.trim() === ""))) out.breakBefore = true;
        else out.breakAfter = true;
      } else noteWordPart(cx, child);
    }
  };
  const walk = (list: readonly ChildNode[], base: ReadonlySet<string>, href: string | null): void => {
    for (const child of list.filter(isTag)) {
      if (child.name === "w:r") run(child, base, href);
      else if (child.name === "w:sdt") {
        const tag = sdtPropertyVal(child, "tag");
        const first = childNamed(findDescendants(child, "w:r")[0], "w:rPr");
        if (isSlotTag(tag)) {
          cx.accounted.add(child);
          addNote(cx, "missing", "slot-in-line", "This list shares its line with other text, which Oakportal cannot print.", tag);
        } else if (isStructureTag(tag) || !token(child, styled(first, base), href)) {
          walk(isStructureTag(tag) ? enterControl(cx, child, scope, true).children : (childNamed(child, "w:sdtContent")?.children ?? []), base, href);
          if (!cx.accounted.has(child) && tag) {
            cx.accounted.add(child);
            addNote(cx, "missing", "field-picture", "The field “" + ruleFieldLabel(convertedKey(tag)) + "” holds no text (a picture, perhaps). It is not in the new template.", tag);
          }
        }
      } else if (child.name === "w:p") walk(child.children, base, href);
      else if (child.name === "w:hyperlink") walk(child.children, base, cx.links.get(child.attribs["r:id"] ?? "") ?? null);
      else {
        if (noteWordPart(cx, child)) walk(child.children, base, href);
      }
    }
  };
  walk(children, inherited, null);
  if (elementText({ children } as Element).trim() !== "" && out.nodes.length === 0 && !hidden) addNote(cx, "missing", "text-lost", "Text here could not be read.");
  return out;
}
