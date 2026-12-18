import { Card, Pill } from "@/components/ui";
import type { PillTone } from "@/components/ui";
import type { JobStatusRow } from "@/lib/jobs/list-job-status";
import { formatDateTime } from "@/lib/time/format";

const HEALTH: Record<JobStatusRow["health"], { tone: PillTone; text: string }> = {
  ok: { tone: "green", text: "On time" },
  waiting: { tone: "grey", text: "Waiting for first run" },
  late: { tone: "amber", text: "Has not run lately" },
  failed: { tone: "red", text: "Last run failed" },
};

// The scheduled jobs in plain words: when each last ran and how it went. Shown to Admins when the scheduler is on.
export function JobsCard({ rows }: { rows: readonly JobStatusRow[] }) {
  if (rows.length === 0) return null;
  return (
    <Card title="Jobs" subtitle="Scheduled work that runs on its own, and when it last ran">
      <div className="t-own">
        <table className="t">
          <thead>
            <tr>
              <th>Job</th>
              <th>Last run</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <td data-l="Job">{row.label}</td>
                <td data-l="Last run">{row.lastStartedAt ? formatDateTime(row.lastStartedAt) : "Not yet"}</td>
                <td data-l="Status">
                  <Pill tone={HEALTH[row.health].tone}>{HEALTH[row.health].text}</Pill>
                  {row.detail ? <span className="s"> {row.detail}</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
