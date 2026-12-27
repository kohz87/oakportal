import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import type { SectionAttrs, SectionRule } from "../oak-node-schemas";

// The rule by which a part of a numbered section comes and goes by itself while its heading prints, or null when it only follows the heading.
export function ownRule(attrs: Pick<SectionAttrs, "repeat" | "rule" | "use">): SectionRule | null {
  return attrs.use === "required" ? null : wholeRule(attrs);
}
