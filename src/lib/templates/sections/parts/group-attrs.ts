import { personRule } from "@/lib/templates/repeats/person-rule";
import type { SectionAttrs } from "../oak-node-schemas";

// The settings of a section of the list with its parts (group-parts.ts), as one: the heading's own, and for whom the part under it prints.
export function groupAttrs([head, ...parts]: readonly [SectionAttrs, ...SectionAttrs[]]): SectionAttrs {
  const listed = parts.find((one) => one.repeat !== null);
  if (!listed) return head;
  return { ...head, repeat: listed.repeat, rule: personRule(listed) ?? head.rule, ...(listed.posts ? { posts: listed.posts } : {}) };
}
