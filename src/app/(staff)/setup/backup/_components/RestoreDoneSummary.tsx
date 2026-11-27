import { KeyValue } from "@/components/ui";
import type { RestoreReport } from "@/lib/backup/restore/restore-types";

// The finished restore as a short summary: counts only, no list to scroll.
export function RestoreDoneSummary({ report }: { report: RestoreReport }) {
  const changed = report.models.filter((entry) => entry.removed > 0 || entry.restored > 0).length;
  return (
    <div className="stack form-gap" role="status">
      <h2>Restore finished</h2>
      <KeyValue
        pairs={[
          ["Backup restored", report.backupName],
          ["Record types replaced", String(changed)],
          ["Records put back", report.rowsRestored.toLocaleString("en-SG")],
          ["Records replaced", report.rowsRemoved.toLocaleString("en-SG")],
          ["Stored files put back", report.filesRestored.toLocaleString("en-SG")],
          ["Old stored files removed", report.filesRemoved.toLocaleString("en-SG")],
          ["Safety backup", report.safetyBackupName],
        ]}
      />
      {report.notices.map((notice) => (
        <p key={notice} className="mut">{notice}</p>
      ))}
    </div>
  );
}
