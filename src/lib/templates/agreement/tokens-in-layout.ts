import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { layoutText } from "./layout-text";

// The names of the places ("fee.companyName") a piece of an agreement block's layout holds, in order, with repeats.
export function tokensInLayout(node: TiptapNode): string[] {
  return [...layoutText(node).matchAll(/\{\{([^{}]*)\}\}/g)].map((match) => match[1] ?? "");
}
