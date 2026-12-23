import type { Element } from "domhandler";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { resolutionPrototype } from "@/lib/templates/oak-doc/resolution-prototype";
import type { ServiceModel } from "@/lib/templates/sections/agreement-attrs-schema";
import type { Converter } from "./convert-types";
import { isWordOn } from "./is-word-on";
import { resolutionLine } from "./resolution-line";

// How the lines of a scope of work are set: as the first paragraph and first words of the slot, which filling the Word file goes by. Two lines, the first of a service and one after another, as the space between them differs from
// that above the first in some files. The word in them only carries its letters.
export function serviceModel(cx: Converter, slot: Element): ServiceModel {
  const prototype = resolutionPrototype(slot);
  // Filling the file adds no mark that the slot names itself, so one it turns off stays off.
  const off = ([["w:b", "bold"], ["w:i", "italic"], ["w:strike", "strike"]] as const).filter(([name]) => { const said = childNamed(prototype.runProperties, name); return said && !isWordOn(said); }).map(([, mark]) => mark);
  const lines = [0, 1].map(() => {
    // They say nothing of how the letter's own text is set.
    const line = resolutionLine({ ...cx, spacings: [] }, prototype, "wording");
    const [word] = line.content!;
    // It is no field; only its capitals count.
    const marks = (word!.marks ?? []).filter(({ type, attrs }) => type !== FIELD_LOOK || attrs?.letterCase === "upper");
    line.content = [{ type: "text", text: "x", ...(marks.length > 0 ? { marks } : {}) }];
    return line;
  });
  return { lines, off };
}
