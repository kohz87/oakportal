import Link from "next/link";
import { cx } from "@/components/ui/cx";

export interface OlderConversionChipProps {
  /** How many templates in use an older converter made, whatever the list is searched for. */
  count: number;
  on: boolean;
  search: string;
  category: string;
}

// The filter for templates in use whose dates print whole, because an older converter made them from Word. It is a link, so it lives in the address; without any there is nothing to choose.
export function OlderConversionChip({ count, on, search, category }: OlderConversionChipProps) {
  if (count === 0 && !on) return null;
  const params = new URLSearchParams([["q", search], ["cat", category], ["older", on ? "" : "1"]].filter(([, value]) => value));
  return (
    <Link href={"/setup/templates" + (params.size > 0 ? "?" + params.toString() : "")} className={cx("chip", on && "on")} aria-current={on ? "true" : undefined}>
      Older conversion {count}
    </Link>
  );
}
