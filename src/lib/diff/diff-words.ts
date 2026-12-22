import { diffList } from "./diff-list";
import type { DiffPart } from "./diff-types";
import { splitWords } from "./split-words";

// The words removed from and added to a text. The parts that are not "added" joined together are the old text, and those that are not
// "removed" are the new one. A lone space between two changes joins them, so a rewritten phrase reads as one removal and one addition.
export function diffWords(before: string, after: string): DiffPart[] {
  const a = splitWords(before);
  const b = splitWords(after);
  const steps = diffList(a, b);
  const parts: DiffPart[] = [];
  let removed = "";
  let added = "";
  const flush = () => {
    if (removed) parts.push({ kind: "removed", text: removed });
    if (added) parts.push({ kind: "added", text: added });
    removed = "";
    added = "";
  };
  steps.forEach((step, index) => {
    if (step.kind === "removed") removed += a[step.before];
    else if (step.kind === "added") added += b[step.after];
    else {
      const text = a[step.before]!;
      const next = steps[index + 1];
      if (removed && added && /^\s+$/.test(text) && next && next.kind !== "same") {
        removed += text;
        added += text;
        return;
      }
      flush();
      const last = parts.at(-1);
      if (last?.kind === "same") last.text += text;
      else parts.push({ kind: "same", text });
    }
  });
  flush();
  return parts;
}
