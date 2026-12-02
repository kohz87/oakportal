import type { ParentNode } from "domhandler";
import { dropDoubledStop } from "@/lib/templates/drop-doubled-stop";
import { CONDITION_TAG_PREFIX } from "./condition-tag";
import { findDescendants } from "./find-descendants";
import { followingText } from "./following-text";
import { sdtPropertyVal } from "./sdt-property-val";
import { writeControlValue } from "./write-control-value";

// Fills every field control below the root that has a value, and returns the tags that ended up without one: controls with no value,
// or a blank one, are left as they were (the placeholder stays visible) and listed as missing. Condition blocks, repeating
// sections and signature markers are not fields.
export function resolveScalarFields(
  root: ParentNode,
  values: Readonly<Record<string, string>>,
  dates: Readonly<Record<string, string>>,
): string[] {
  const unresolved = new Set<string>();
  for (const sdt of findDescendants(root, "w:sdt")) {
    const tag = sdtPropertyVal(sdt, "tag");
    if (!tag || tag.startsWith(CONDITION_TAG_PREFIX) || tag.startsWith("oakdoc.") || tag.startsWith("repeat.")) continue;
    if (!Object.prototype.hasOwnProperty.call(values, tag)) {
      unresolved.add(tag);
      continue;
    }
    const value = values[tag] ?? "";
    // A blank answer is not printed: the placeholder stays visible, and the tag is listed as missing.
    if (value.trim() === "" && !tag.endsWith(".isPlural")) {
      unresolved.add(tag);
      continue;
    }
    // A value ending in "." right before the sentence's own full stop would print "..": the sentence keeps one.
    writeControlValue(sdt, dates[tag] ? value : dropDoubledStop(value, followingText(sdt)), dates[tag]);
  }
  return [...unresolved].sort();
}
