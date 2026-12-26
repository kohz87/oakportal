import { shownCode } from "@/lib/labels/shown-code";

// What a person reads when an intake item has changes no applier can write.
export function unsupportedResourceMessage(resource: string): string {
  return "Changes to " + shownCode(resource) + " cannot be applied from the inbox yet. Reject this item instead.";
}
