import { describe, expect, it } from "vitest";
import type { JobStatusRow } from "@/lib/jobs/list-job-status";
import { buildJobNotices } from "./build-job-notices";

const row = (label: string, health: JobStatusRow["health"]): JobStatusRow => ({
  name: label, label, health, lastStartedAt: null, lastStatus: null, detail: null,
});

describe("buildJobNotices", () => {
  it("says nothing when every job is on time", () => {
    expect(buildJobNotices([row("Scheduled backups", "ok"), row("Bin clean-up", "waiting")])).toEqual([]);
  });
  it("names the failed and the late jobs", () => {
    const notices = buildJobNotices([row("Scheduled backups", "failed"), row("Signing reminders", "late")]);
    expect(notices.map((n) => n.id)).toEqual(["jobs-failed", "jobs-late"]);
    expect(notices[0]!.text).toContain("Scheduled backups");
    expect(notices[1]!.text).toContain("Signing reminders");
  });
});
