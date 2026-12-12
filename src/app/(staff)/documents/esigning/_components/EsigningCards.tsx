import { shortCompanyName } from "@/lib/labels/short-company-name";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { EnvelopeTabKey } from "@/server/esigning/envelope-tabs";
import { wizardResumeHref } from "../new/_lib/wizard-resume-href";
import { EmptyState, StatusPill, type EmptyDescription } from "@/components/ui";
import { formatRelativeDate } from "@/lib/time/format";
import { signedText, type EnvelopeListRow } from "./envelope-list-row";
import { EnvelopeMatchLine } from "./EnvelopeMatchLine";

// The cards view: one card per envelope. The title is the link and stretches over the card; Resume sits above it.
export function EsigningCards({ rows, empty, emptyAction, tab, listHref, canEdit }: {
  rows: EnvelopeListRow[];
  empty: EmptyDescription;
  emptyAction: ReactNode;
  tab: EnvelopeTabKey;
  listHref: string;
  canEdit: boolean;
}) {
  if (rows.length === 0) return <EmptyState title={empty.title} description={empty.hint} action={emptyAction} />;
  return (
    <section className="grid esg-cards">
      {rows.map((row) => {
        const share = row.signerCount === 0 ? 0 : (row.signedCount / row.signerCount) * 100;
        return (
          <div key={row.id} data-row-id={row.id} className="card esg-card-link">
            <span className="esg-split">
              <span className="esg-muted-small">{row.companyName ? shortCompanyName(row.companyName) : "Ad hoc"}</span>
              <StatusPill status={row.status} />
            </span>
            <Link className="esg-card-title" href={"/documents/esigning/" + row.id + "?back=" + encodeURIComponent(listHref)}>
              <b>{row.title}</b>
            </Link>
            <span className="esg-muted-small">{row.identity}</span>
            <EnvelopeMatchLine text={row.matched} />
            <div className="bar esg-bar">
              <span style={{ "--w": share + "%" } as CSSProperties} />
            </div>
            <span className="esg-muted-small">
              {signedText(row)}
              {row.sentAt && row.followUpLines.length === 0 ? " · sent " + formatRelativeDate(row.sentAt) : ""}
            </span>
            {row.followUpLines.map((line) => (
              <span key={line} className="esg-muted-small">{line}</span>
            ))}
            {tab === "done" && row.completedText ? <span className="esg-muted-small">Completed on {row.completedText}</span> : null}
            {tab === "draft" && canEdit ? (
              <Link className="btn sm esg-card-action" href={wizardResumeHref(row.id, listHref)} aria-label={"Resume " + row.title}>
                Resume
              </Link>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}
