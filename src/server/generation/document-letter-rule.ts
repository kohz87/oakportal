import { letterMarkOf } from "@/lib/templates/letter/letter-mark-of";
import type { LetterRule } from "@/lib/templates/letter/letter-rule";
import { readEditableHtml } from "./read-editable-html";

// How the fonts and sizes of a stored page print (letter-rule.ts): as its mark says, or without one "kept" when it holds sizes from before there was a mark.
export function documentLetterRule(content: string): LetterRule {
  return letterMarkOf(content) ?? (/<[a-z][^<>]* style="[^"<>]*font-size:/.test(readEditableHtml(content)) ? "kept" : "now");
}
