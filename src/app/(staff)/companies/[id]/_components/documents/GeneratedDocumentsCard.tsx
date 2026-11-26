import { Card, EmptyState, ListRow, StatusPill } from "@/components/ui";
import { formatDate } from "@/lib/time/format-date";
import type { CompanyGeneratedRow } from "./load-company-generated";

export interface GeneratedDocumentsCardProps {
  rows: CompanyGeneratedRow[] | null;
}

// Generated documents for this client, newest first, each linking to the document.
export function GeneratedDocumentsCard({ rows }: GeneratedDocumentsCardProps) {
  if (rows === null) {
    return (
      <Card title="Generated documents" subtitle="Letters and resolutions drafted for this client">
        <p className="foot-note">You do not have access to generated documents.</p>
      </Card>
    );
  }
  return (
    <Card title="Generated documents" subtitle={rows.length ? rows.length + " for this client" : "Letters and resolutions drafted for this client"}>
      {rows.length === 0 ? (
        <EmptyState
          title="No generated documents yet"
          description="Documents generated for this client will appear here."
        />
      ) : (
        rows.map((row) => (
          <ListRow
            key={row.id}
            href={"/documents/generated/" + row.id}
            title={row.title}
            subtitle={(row.templateName ? row.templateName + " · " : "") + formatDate(row.updatedAt)}
            right={<StatusPill status={row.status} />}
          />
        ))
      )}
    </Card>
  );
}
