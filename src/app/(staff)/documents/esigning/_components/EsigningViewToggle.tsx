import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { buildEnvelopeListHref } from "../_lib/envelope-list-href";
import type { EnvelopeListParams } from "../_lib/read-envelope-list-params";

// Switches the list between the table and the cards.
export function EsigningViewToggle({ params }: { params: EnvelopeListParams }) {
  const views = [
    { value: "table", label: "Table" },
    { value: "cards", label: "Cards" },
  ] as const;
  return (
    <nav className="seg seg-compact" aria-label="List view">
      {views.map((view) => {
        const on = params.view === view.value;
        return (
          <Link
            key={view.value}
            href={buildEnvelopeListHref(params, { view: view.value })}
            className={cx(on && "on")}
            aria-current={on ? "page" : undefined}
          >
            {view.label}
          </Link>
        );
      })}
    </nav>
  );
}
