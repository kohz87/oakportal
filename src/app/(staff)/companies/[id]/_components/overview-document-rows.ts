import type { PillTone } from "@/components/ui";
import { statusLabel } from "@/components/ui/statusLabel";
import { statusTone } from "@/components/ui/statusTone";
import { queueStatusTone } from "@/app/(staff)/documents/vault/_lib/queue-status-tone";
import type { PipelineStatus } from "@/generated/prisma/client";
import { queueStatusLabel } from "@/server/vault/queue-status-label";
import { categoryLabel } from "./documents/category-label";
import type { OverviewData } from "./load-overview-data";

export type OverviewDocumentRow = {
  id: string;
  kind: "Generated" | "Vault";
  title: string;
  sub: string;
  href: string;
  date: Date;
  status: { label: string; tone: PillTone };
};

// The generated documents and the vault files of a company as one list, newest first, cut to the limit. A source the person cannot
// read (null) adds nothing.
export function overviewDocumentRows(data: Pick<OverviewData, "generated" | "vault">, limit: number): OverviewDocumentRow[] {
  const generated: OverviewDocumentRow[] = (data.generated ?? []).map((g) => ({
    id: "generated-" + g.id,
    kind: "Generated",
    title: g.title,
    sub: g.templateName ? g.templateName : "Generated document",
    href: "/documents/generated/" + g.id,
    date: g.updatedAt,
    status: { label: statusLabel(g.status), tone: statusTone(g.status) },
  }));
  const vault: OverviewDocumentRow[] = (data.vault ?? []).map((v) => {
    const label = queueStatusLabel(v.pipelineStatus as PipelineStatus, v.financialStatus);
    return {
      id: "vault-" + v.id,
      kind: "Vault",
      title: v.fileName,
      sub: v.category ? categoryLabel(v.category) : "Not sorted",
      href: "/documents/vault/" + v.id,
      date: v.createdAt,
      status: { label, tone: queueStatusTone(label) },
    };
  });
  return [...generated, ...vault].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, limit);
}
