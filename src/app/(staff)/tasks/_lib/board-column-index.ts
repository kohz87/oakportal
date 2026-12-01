import type { TaskRowView } from "./to-task-view";

// The column of an open task: by its stage's name first (the one at its own position when several share the name), then by position
// (the nearest column at or before it).
export function boardColumnIndex(ordered: readonly { position: number; name: string }[], row: TaskRowView): number {
  const named = ordered.flatMap((stage, i) => (row.stageName !== null && stage.name === row.stageName ? [i] : []));
  if (named.length > 0) return named.find((i) => ordered[i]?.position === row.stagePosition) ?? named[0] ?? 0;
  const at = row.stagePosition ?? 0;
  return ordered.reduce((found, stage, i) => (stage.position <= at ? i : found), 0);
}
