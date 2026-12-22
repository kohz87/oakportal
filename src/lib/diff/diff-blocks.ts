import { diffList } from "./diff-list";
import type { DiffBlock, DiffRow } from "./diff-types";
import { diffWords } from "./diff-words";
import { pairBlocks } from "./pair-blocks";

// Two versions of a document, block by block: unchanged blocks, blocks added or removed, and edited blocks with their changed words.
// The rows' before blocks, in order, are the old document, and their after blocks the new one.
export function diffBlocks(before: readonly DiffBlock[], after: readonly DiffBlock[]): DiffRow[] {
  const key = (block: DiffBlock) => JSON.stringify([block.look, block.format, block.text]);
  const whole = (kind: "same" | "added" | "removed", block: DiffBlock): DiffRow => ({
    kind,
    before: kind === "added" ? null : block,
    after: kind === "removed" ? null : block,
    parts: block.text === "" ? [] : [{ kind, text: block.text }],
    formatOnly: false,
  });
  const rows: DiffRow[] = [];
  let removed: DiffBlock[] = [];
  let added: DiffBlock[] = [];
  const flush = () => {
    let i = 0;
    let j = 0;
    for (const [atA, atB] of [...pairBlocks(removed, added), [removed.length, added.length] as const]) {
      while (i < atA) rows.push(whole("removed", removed[i++]!));
      while (j < atB) rows.push(whole("added", added[j++]!));
      const old = removed[i++];
      const now = added[j++];
      if (old && now) rows.push({ kind: "changed", before: old, after: now, parts: diffWords(old.text, now.text), formatOnly: old.text === now.text });
    }
    removed = [];
    added = [];
  };
  for (const step of diffList(before.map(key), after.map(key))) {
    if (step.kind === "removed") removed.push(before[step.before]!);
    else if (step.kind === "added") added.push(after[step.after]!);
    else {
      flush();
      rows.push(whole("same", after[step.after]!));
    }
  }
  flush();
  return rows;
}
