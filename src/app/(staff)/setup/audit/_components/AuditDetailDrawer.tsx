"use client";

import { useRouter } from "next/navigation";
import { plainAuditSummary } from "@/lib/labels/plain-audit-summary";
import { shownCode } from "@/lib/labels/shown-code";
import { DataTable, Drawer, DrawerHead, KeyValue, Pill, type DataColumn } from "@/components/ui";
import { auditActionTitle } from "../_lib/audit-action-title";
import type { AuditDetailView } from "../_lib/load-audit-detail";

export interface AuditDetailDrawerProps {
  detail: AuditDetailView;
  closeHref: string;
}

interface DiffView {
  key: string;
  field: string;
  before: string;
  after: string;
}

const COLUMNS: readonly DataColumn<DiffView>[] = [
  { key: "field", label: "Field" },
  { key: "before", label: "Before", width: "grow" },
  { key: "after", label: "After", width: "grow" },
];

// The detail of one audit entry. Values arrive already redacted; closing the drawer returns to the filtered list.
export function AuditDetailDrawer({ detail, closeHref }: AuditDetailDrawerProps) {
  const router = useRouter();
  const diff: DiffView[] = detail.rows.map((row) => ({
    key: row.path,
    field: shownCode(row.path),
    before: row.before ?? "—",
    after: row.after ?? "—",
  }));
  const hasSecret = detail.rows.some((row) => row.secret);
  return (
    <Drawer open label="Audit entry" onClose={() => router.replace(closeHref)}>
      <DrawerHead title={auditActionTitle(detail.action)} hover={shownCode(detail.action)} />
      <div className="stack">
        <Pill tone="blue">{detail.source}</Pill>
        <p>{plainAuditSummary(detail.summary)}</p>
        <KeyValue
          pairs={[
            ["When", detail.time],
            ["User", detail.actor],
            ["Area", shownCode(detail.resource)],
            ["Record", detail.resourceId ?? "—"],
            ["IP", detail.ip ?? "—"],
          ]}
        />
        <h3>Changes</h3>
        {diff.length === 0 ? (
          <p className="sub">No field changes were recorded for this entry.</p>
        ) : (
          <DataTable columns={COLUMNS} rows={diff} rowKey={(row) => row.key} />
        )}
        {hasSecret ? <p className="sub">Secret values such as passwords and tokens are never shown.</p> : null}
      </div>
    </Drawer>
  );
}
