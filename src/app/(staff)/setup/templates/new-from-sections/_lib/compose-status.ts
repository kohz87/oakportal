import type { QuestionConflict } from "@/lib/templates/compose/merge-questions";
import { countNoun } from "@/lib/labels/count-noun";

// The line beside Create template, and whether everything it needs is there.
export function composeStatus({ picked, name, open }: { picked: number; name: string; open: readonly QuestionConflict[] }): { text: string; ready: boolean } {
  if (picked === 0) return { text: "Pick at least one section.", ready: false };
  if (!name.trim()) return { text: "Give the template a name.", ready: false };
  if (open.length > 0) return { text: "Choose how to ask “" + open[0]!.label + "”.", ready: false };
  return { text: countNoun(picked, "section") + " ready.", ready: true };
}
