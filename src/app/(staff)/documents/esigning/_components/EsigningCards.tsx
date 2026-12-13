import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState, type EmptyDescription } from "@/components/ui";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { envelopeHref } from "../_lib/envelope-href";
import { CellLink } from "./CellLink";
import type { EnvelopeListRow } from "./envelope-list-row";
import { EnvelopeMatchLine } from "./EnvelopeMatchLine";
import { ListStatusPill } from "./ListStatusPill";
import { RowAction } from "./RowAction";
import { SignatureProgress } from "./SignatureProgress";

// The cards view: one card per envelope, with the table's status, progress and button. The title is the link and stretches over
// the card; the progress and the button sit above it.
export function EsigningCards({ rows, empty, emptyAction, listHref }: {
  rows: EnvelopeListRow[];
  empty: EmptyDescription;
  emptyAction: ReactNode;
  listHref: string;
}) {
  if (rows.length === 0) return <EmptyState title={empty.title} description={empty.hint} action={emptyAction} />;
  return (
    <section className="grid esg-cards">
      {rows.map((row) => (
        <div key={row.id} data-row-id={row.id} className="card esg-card-link">
          <span className="esg-split">
            <span className="esg-muted-small">{row.companyName ? shortCompanyName(row.companyName) : "Ad hoc"}</span>
            <ListStatusPill status={row.status} />
          </span>
          <Link className="esg-card-title" href={envelopeHref(row, listHref)}>
            <b>{row.title}</b>
          </Link>
          <span className="esg-muted-small">{row.identity}</span>
          <EnvelopeMatchLine text={row.matched} />
          <SignatureProgress signing={row.signatures} title={row.title} />
          {row.stageAt ? <span className="esg-muted-small">{row.stageAt}</span> : null}
          {row.lastActivity ? (
            <span className="esg-tip">
              <CellLink href={envelopeHref(row, listHref)} title={row.lastActivity.title}>
                <span className="esg-muted-small">Last activity {row.lastActivity.date}</span>
              </CellLink>
            </span>
          ) : null}
          <RowAction row={row} listHref={listHref} />
        </div>
      ))}
    </section>
  );
}
