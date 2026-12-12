import { Card, ListRow, Pill, StatusPill } from "@/components/ui";
import { formatDate } from "@/lib/time/format-date";
import { queueStatusLabel } from "@/server/vault/queue-status-label";
import { queueStatusTone } from "@/app/(staff)/documents/vault/_lib/queue-status-tone";
import type { PipelineStatus } from "@/generated/prisma/client";
import { categoryLabel } from "./documents/category-label";
import type { OverviewData } from "./load-overview-data";

export interface SummaryDocumentsCardProps {
  data: OverviewData;
}

// "Documents" (mockup): the latest generated documents, then the latest vault files, each linked.
export function SummaryDocumentsCard({ data }: SummaryDocumentsCardProps) {
  const generated = (data.generated ?? []).slice(0, 2);
  const vault = (data.vault ?? []).slice(0, 2);
  return (
    <Card title="Documents" subtitle="Vault and generated">
      <div className="list">
        {generated.map((g) => (
          <ListRow
            key={"g" + g.id}
            href={"/documents/generated/" + g.id}
            title={g.title}
            subtitle={(g.templateName ? g.templateName + " · " : "") + formatDate(g.updatedAt)}
            right={<StatusPill status={g.status} />}
          />
        ))}
        {vault.map((v) => {
          const label = queueStatusLabel(v.pipelineStatus as PipelineStatus, v.financialStatus);
          return (
            <ListRow
              key={"v" + v.id}
              href={"/documents/vault/" + v.id}
              title={v.fileName}
              subtitle={(v.category ? categoryLabel(v.category) : "Not sorted") + " · " + formatDate(v.createdAt)}
              right={<Pill tone={queueStatusTone(label)}>{label}</Pill>}
            />
          );
        })}
        {generated.length + vault.length === 0 ? <div className="empty">No documents yet</div> : null}
      </div>
    </Card>
  );
}
