import type { ComposePick, ComposeSource } from "@/lib/templates/compose/compose-types";

// What the page says before a template is made from one that is switched off (nobody has checked it yet, perhaps): the new one starts off too.
// Null when all are on.
export function switchedOffNote(sources: readonly ComposeSource[], picks: readonly ComposePick[]): string | null {
  const off = sources.filter((source) => !source.active && picks.some((pick) => pick.templateId === source.id)).map((source) => "“" + source.name + "”");
  if (off.length === 0) return null;
  const names = off.length === 1 ? off[0]! : off.slice(0, -1).join(", ") + " and " + off.at(-1)!;
  return "The new template starts switched off, because " + names + (off.length === 1 ? " is" : " are") + " switched off. Check it, then switch it on.";
}
