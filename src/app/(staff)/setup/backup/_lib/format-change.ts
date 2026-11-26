// The change column of the restore preview: "+12", "-3" or "0".
export function formatChange(change: number): string {
  if (change > 0) return "+" + change.toLocaleString("en-SG");
  if (change < 0) return "-" + Math.abs(change).toLocaleString("en-SG");
  return "0";
}
