// The 0-based entry a control belongs to ("answer:ROLES#2" is entry 2), or null for a control outside a repeating section.
export function entryOfInputName(name: string | undefined): number | null {
  const match = /#(\d+)$/.exec(name ?? "");
  return match ? parseInt(match[1], 10) : null;
}
