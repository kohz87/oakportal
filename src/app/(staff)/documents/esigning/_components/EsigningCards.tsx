import { shortCompanyName } from "@/lib/labels/short-company-name";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { EmptyState, StatusPill, type EmptyDescription } from "@/components/ui";
import { formatRelativeDate } from "@/lib/time/format";
import { signedText, type EnvelopeListRow } from "./envelope-list-row";
import { EnvelopeMatchLine } from "./EnvelopeMatchLine";

// The cards view: one card per envelope, with its status and signing progress.
export function EsigningCards({ rows, empty, emptyAction }: { rows: EnvelopeListRow[]; empty: EmptyDescription; emptyAction: ReactNode }) {
  if (rows.length === 0) return <EmptyState title={empty.title} description={empty.hint} action={emptyAction} />;
  return (
    <section className="grid esg-cards">
      {rows.map((row) => {
        const share = row.signerCount === 0 ? 0 : (row.signedCount / row.signerCount) * 100;
        return (
          <Link key={row.id} href={"/documents/esigning/" + row.id} className="card esg-card-link">
            <span className="esg-split">
              <span className="esg-muted-small">{row.companyName ? shortCompanyName(row.companyName) : "Ad hoc"}</span>
              <StatusPill status={row.status} />
            </span>
            <b>{row.title}</b>
            <EnvelopeMatchLine text={row.matched} />
            <div className="bar esg-bar">
              <span style={{ "--w": share + "%" } as CSSProperties} />
            </div>
            <span className="esg-muted-small">
              {signedText(row)}
              {row.sentAt ? " · sent " + formatRelativeDate(row.sentAt) : ""}
            </span>
          </Link>
        );
      })}
    </section>
  );
}
