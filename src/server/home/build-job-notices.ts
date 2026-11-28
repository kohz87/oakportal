import type { JobStatusRow } from "@/lib/jobs/list-job-status";
import type { SystemNotice } from "./build-system-notices";

// Plain-words notices for scheduled jobs that failed last time or have not run on time.
export function buildJobNotices(rows: JobStatusRow[]): SystemNotice[] {
  const notices: SystemNotice[] = [];
  const failed = rows.filter((row) => row.health === "failed");
  const late = rows.filter((row) => row.health === "late");
  if (failed.length > 0) {
    notices.push({
      id: "jobs-failed",
      title: "A scheduled job failed",
      text: "The last run did not finish: " + failed.map((row) => row.label).join(", ") + ". See the Jobs list on Backup and restore for when it ran.",
    });
  }
  if (late.length > 0) {
    notices.push({
      id: "jobs-late",
      title: "A scheduled job has not run lately",
      text: "These have not run when expected: " + late.map((row) => row.label).join(", ") + ". Check that the server is running and the scheduler is on.",
    });
  }
  return notices;
}
