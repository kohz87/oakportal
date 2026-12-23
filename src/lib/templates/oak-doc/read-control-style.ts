import type { Element } from "domhandler";
import { childNamed } from "./child-named";
import { readTitleOptions, type TitleOptions } from "./read-title-options";
import { sdtPropertyVal } from "./sdt-property-val";

// How one field of a Word file asks to be printed: Word's own date pattern of the control, or the pattern and the case its title names.
export function readControlStyle(sdt: Element): TitleOptions {
  const options = readTitleOptions(sdtPropertyVal(sdt, "alias"));
  const pattern = childNamed(childNamed(childNamed(sdt, "w:sdtPr"), "w:date"), "w:dateFormat")?.attribs["w:val"];
  return { ...options, dateFormat: pattern ?? options.dateFormat };
}
