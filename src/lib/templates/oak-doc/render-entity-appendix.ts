import { cloneNode, type ChildNode, type Element } from "domhandler";
import { AGREEMENT_PROTOTYPE_TAGS as TAGS } from "./agreement-prototype-tags";
import { childNamed } from "./child-named";
import { fillPrototypeField } from "./fill-prototype-field";
import { findControlsTagged } from "./find-controls-tagged";
import type { OakDocAgreementEntity } from "./oak-doc-agreement-types";
import { setTextValue } from "./set-text-value";
import { wordElement } from "./word-element";

// The companies list of an engagement letter. A slot that holds a line with the name and UEN fields is repeated for each company, keeping
// its own numbering and formatting; an empty slot gets "1. Name (UEN: x)" lines.
export function renderEntityAppendix(slot: Element, entities: readonly OakDocAgreementEntity[]): ChildNode[] {
  const content = childNamed(slot, "w:sdtContent");
  if (content && findControlsTagged(content, TAGS.entityName).length > 0) {
    return entities.flatMap((entity) => {
      const copy = cloneNode(content, true);
      fillPrototypeField(copy, TAGS.entityName, entity.name);
      fillPrototypeField(copy, TAGS.entityUen, entity.uen);
      return [...copy.children];
    });
  }
  return entities.map((entity, index) => {
    const text = wordElement("w:t");
    setTextValue(text, index + 1 + ". " + entity.name + " (UEN: " + entity.uen + ")");
    return wordElement("w:p", {}, [wordElement("w:pPr", {}, [wordElement("w:ind", { "w:left": "720", "w:hanging": "360" })]), wordElement("w:r", {}, [text])]);
  });
}
