// Which item a key moves to in an open ValueMenu: arrows step (and wrap), Home and End jump. null for any other key.
export function valueMenuStep(key: string, index: number, count: number): number | null {
  if (count <= 0) return null;
  if (key === "ArrowDown") return (index + 1) % count;
  if (key === "ArrowUp") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}
