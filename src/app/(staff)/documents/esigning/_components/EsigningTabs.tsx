import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { ENVELOPE_TAB_KEYS, type EnvelopeTabKey } from "@/server/esigning/envelope-tabs";
import { buildEnvelopeListHref } from "../_lib/envelope-list-href";
import type { EnvelopeListParams } from "../_lib/read-envelope-list-params";

const LABELS: Record<EnvelopeTabKey, string> = {
  all: "All",
  attn: "Needs attention",
  wait: "Waiting",
  done: "Completed",
  void: "Voided or expired",
};

export interface EsigningTabsProps {
  params: EnvelopeListParams;
  counts: Record<EnvelopeTabKey, number>;
}

// The five tabs of the list. Counts ignore the search text, as in the mockup.
export function EsigningTabs({ params, counts }: EsigningTabsProps) {
  return (
    <nav className="seg seg-compact" aria-label="Envelope filter">
      {ENVELOPE_TAB_KEYS.map((key) => {
        const on = params.tab === key;
        return (
          <Link
            key={key}
            href={buildEnvelopeListHref(params, { tab: key })}
            className={cx(on && "on")}
            aria-current={on ? "page" : undefined}
          >
            {LABELS[key]} <span className="n">{counts[key]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
