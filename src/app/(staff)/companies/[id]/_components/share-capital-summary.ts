import { humanizeEnum } from "@/lib/labels/humanize-enum";

export type ShareClassLine = { key: string; text: string };

export interface ShareCapitalLine {
  id: string;
  shareClass: string;
  currency: string;
  numberOfShares: string;
  isTreasury: boolean;
}

// Issued shares and one line per share class and currency. Treasury shares are left out. Counts are added as BigInt, so a large
// count keeps every digit; the thousands separators are en-SG.
export function shareCapitalSummary(lines: readonly ShareCapitalLine[]): { issuedShares: string | null; classes: ShareClassLine[] } {
  const live = lines.filter((line) => !line.isTreasury);
  if (live.length === 0) return { issuedShares: null, classes: [] };
  const groups = new Map<string, { key: string; shareClass: string; currency: string; shares: bigint }>();
  let total = BigInt(0);
  for (const line of live) {
    const shares = BigInt(line.numberOfShares);
    total += shares;
    const key = line.shareClass + "|" + line.currency;
    const group = groups.get(key);
    if (group) group.shares += shares;
    else groups.set(key, { key, shareClass: line.shareClass, currency: line.currency, shares });
  }
  const classes = [...groups.values()].map((group) => ({
    key: group.key,
    text: humanizeEnum(group.shareClass) + " · " + group.shares.toLocaleString("en-SG") + (group.shares === BigInt(1) ? " share" : " shares") + " · " + group.currency,
  }));
  return { issuedShares: total.toLocaleString("en-SG"), classes };
}
