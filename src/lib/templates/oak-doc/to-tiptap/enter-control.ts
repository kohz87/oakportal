import { isTag, type ChildNode, type Element } from "domhandler";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { CONDITION_TAG_PREFIX } from "@/lib/templates/oak-doc/condition-tag";
import { isItemFieldTag } from "@/lib/templates/oak-doc/is-item-field-tag";
import { personSectionLabel } from "@/lib/templates/oak-doc/person-section-label";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { addNote } from "./add-note";
import { convertCondition } from "./convert-condition";
import type { Converter, Scope } from "./convert-types";
import { describeCondition } from "./describe-condition";
import { isAloneInList } from "./is-alone-in-list";
import { repeatOfTag } from "./repeat-of-tag";
import { sameCondition } from "./same-condition";

// Goes into a control that holds blocks, table rows or cells: what is inside, and what that depends on now. What cannot be carried is
// written in the report and its text kept, so wording is never dropped in silence. Not for fields. sentence: the control is in a line of text.
export function enterControl(cx: Converter, sdt: Element, scope: Scope, sentence = false): { children: ChildNode[]; scope: Scope } {
  const tag = sdtPropertyVal(sdt, "tag");
  const content = childNamed(sdt, "w:sdtContent");
  const children = content?.children ?? [];
  if (tag) cx.accounted.add(sdt);
  if (tag.startsWith(CONDITION_TAG_PREFIX)) {
    const condition = cx.definitions.get(tag.slice(CONDITION_TAG_PREFIX.length));
    if (!condition) {
      addNote(cx, "changed", "condition-undefined", "A condition here has no test in the Word file, so its text always printed. It still does.", tag);
      return { children, scope };
    }
    if (sameCondition(scope.rule, condition)) return { children, scope };
    const about = describeCondition(condition);
    const refuse = (code: string, why: string) => {
      addNote(cx, "missing", code, "This text printed only when " + about + ". " + why + " It always prints now.", tag);
      return { children, scope };
    };
    if (isItemFieldTag(condition.field)) return refuse("condition-person", "That is decided for each person, which a section cannot do.");
    if (sentence) return refuse("condition-sentence", "It is part of a sentence. Make two sections, or use a field.");
    if (scope.inCell) return refuse("condition-cell", "It is inside a table cell.");
    if (scope.rule) return refuse("condition-nested", "It is inside another condition, and a section has one rule.");
    // When everything the list repeats is under the condition, the whole repeated section can follow it.
    if (scope.repeat && !isAloneInList(sdt)) return refuse("condition-in-list", "It is a part of a repeated section.");
    const { problem } = convertCondition(condition);
    if (problem === "no-field") return refuse("condition-field", ruleFieldLabel(condition.field) + " cannot be tested in Oakportal.");
    if (problem === "never-matches") addNote(cx, "changed", "condition-never", "The Word file tests the printed words here (" + about + "), but compares them with a code, so they never match. The section keeps that answer. Check what was meant.", tag);
    cx.entered.push({ tag, rule: condition, repeat: null, place: cx.place });
    return { children, scope: { ...scope, rule: condition } };
  }
  const properties = childNamed(sdt, "w:sdtPr");
  if (childNamed(properties, "w15:repeatingSection")) {
    const item = children.filter(isTag).find((child) => child.name === "w:sdt" && childNamed(childNamed(child, "w:sdtPr"), "w15:repeatingSectionItem"));
    const inside = { children: childNamed(item, "w:sdtContent")?.children ?? children, scope };
    const people = repeatOfTag(tag);
    const name = personSectionLabel(tag || "list");
    if (!people) {
      addNote(cx, "missing", "repeat-kind", "This text repeated for each of “" + name + "”, a list Oakportal does not repeat. It prints once.", tag);
      return inside;
    }
    if (sentence || scope.inCell || scope.repeat || scope.officer) {
      addNote(cx, "missing", "repeat-place", "This text repeated for each of “" + name + "” inside " + (sentence ? "a sentence" : scope.inCell ? "a table cell" : "another list") + ". It prints once.", tag);
      return inside;
    }
    if ("officer" in people) {
      addNote(cx, "changed", "officer-one", "This text repeated for every “" + name + "”. It is for one person now, picked when the document is made.", tag);
      return { ...inside, scope: { ...scope, officer: { base: people.officer, tag } } };
    }
    cx.repeats += 1;
    cx.entered.push({ tag, rule: null, repeat: cx.repeats, place: cx.place });
    return { ...inside, scope: { ...scope, repeat: { id: cx.repeats, kind: people.kind, tag, name } } };
  }
  if (tag.startsWith("oakdoc.partial:")) addNote(cx, "missing", "partial", "A reusable Word partial stood here. What the file shows of it is kept as text.", tag);
  else if (tag.startsWith("oakdoc.signature.")) addNote(cx, "missing", "signature-marker", "A signature position stood here. Place the signature when the document goes out for signing.", tag);
  else if (tag) addNote(cx, "missing", "control", "The control " + tag + " has no place in Oakportal. Its text is kept.", tag);
  else if (childNamed(properties, "w:docPartObj")) addNote(cx, "missing", "contents", "A part Word builds itself (such as a table of contents) is kept as plain text.");
  return { children, scope };
}
