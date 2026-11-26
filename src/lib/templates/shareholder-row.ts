import type { ShareholderSnapshot } from "./build-template-data-types";

// One shareholder as a repeat-block item. Shares are counted with thousands separators.
export function shareholderRow(holder: ShareholderSnapshot): Record<string, string | null> {
  return {
    name: holder.name,
    shareClass: holder.shareClass,
    shares: holder.shares.toLocaleString("en-SG"),
    percentage: holder.percentage === null ? null : holder.percentage.toFixed(2) + "%",
  };
}
