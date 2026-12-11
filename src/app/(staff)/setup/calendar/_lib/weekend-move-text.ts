// The confirmation sentence for how many open deadlines a weekend-day change will move.
export function weekendMoveText(moving: number): string {
  if (moving === 0) return "No open deadlines will move.";
  if (moving === 1) return "1 open deadline will move to a new date.";
  return moving.toLocaleString("en-SG") + " open deadlines will move to a new date.";
}
