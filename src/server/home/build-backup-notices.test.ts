import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { DAY_MS, HOUR_MS } from "@/lib/time/ms-constants";
import { buildBackupNotices } from "./build-backup-notices";

const NOW = new Date("2026-12-25T04:00:00Z");
const daily = { isEnabled: true, cronPattern: "30 2 * * *", nextRunAt: new Date(NOW.getTime() + HOUR_MS) as Date | null, lastError: null as string | null };
const weekly = { ...daily, cronPattern: "30 2 * * 0" };
const titles = (schedule: typeof daily | null, lastGoodAt: Date | null) => buildBackupNotices({ schedule, lastGoodAt, leftOut: 0, lastWholeAt: lastGoodAt, now: NOW }).map((n) => n.title);

describe("the backup notice", () => {
  it("shows when nothing is scheduled, with or without an earlier backup", () => {
    expect(titles(null, null)).toEqual(["This workspace is not backed up"]);
    expect(titles({ ...daily, isEnabled: false }, NOW)).toEqual(["Backups are not scheduled"]);
  });

  it("shows when the schedule is on and no backup has finished", () => {
    expect(titles(daily, null)).toEqual(["There is no good backup yet"]);
  });

  it("shows exactly when the last good backup is older than the schedule expects, with two hours of room", () => {
    fc.assert(
      fc.property(fc.constantFrom([daily, DAY_MS] as const, [weekly, 7 * DAY_MS] as const), fc.integer({ min: 0, max: 20 * DAY_MS }), ([schedule, every], age) => {
        expect(titles(schedule, new Date(NOW.getTime() - age))).toEqual(age > every + 2 * HOUR_MS ? ["The last good backup is old"] : []);
      }),
    );
  });

  it("says when the last backup had to leave files out, also beside a notice about the schedule", () => {
    const state = { schedule: daily, lastGoodAt: NOW, leftOut: 3, lastWholeAt: new Date("2026-12-20T04:00:00Z"), now: NOW };
    const [notice, ...others] = buildBackupNotices(state);
    expect(others).toEqual([]);
    expect(notice.title).toBe("The last backup is not complete");
    expect(notice.text).toContain("3 files were missing or damaged");
    expect(notice.text).toContain("The last backup with every file is from 20 Dec 2026");
    expect(buildBackupNotices({ ...state, lastWholeAt: null })[0].text).toContain("No backup has every file.");
    const ids = buildBackupNotices({ ...state, schedule: null }).map((n) => n.id);
    expect(ids).toEqual(["backups", "backup-files"]);
  });

  it("does not send people to the backup page when they are on it", () => {
    const old = new Date(NOW.getTime() - 3 * DAY_MS);
    for (const schedule of [null, daily, { ...daily, lastError: "Disk full" }])
      for (const lastGoodAt of [null, old])
        for (const notice of buildBackupNotices({ schedule, lastGoodAt, leftOut: 1, lastWholeAt: null, now: NOW, onBackupPage: true })) expect(notice.text).not.toContain("in Setup, Backup and restore");
  });

  it("says that something went wrong only when it did", () => {
    const text = (schedule: typeof daily) => buildBackupNotices({ schedule, lastGoodAt: new Date(NOW.getTime() - 3 * DAY_MS), leftOut: 0, lastWholeAt: null, now: NOW })[0].text;
    expect(text(daily)).toContain("The next one is due on");
    expect(text(daily)).not.toContain("went wrong");
    expect(text({ ...daily, nextRunAt: new Date(NOW.getTime() - DAY_MS) })).toContain("has not been made");
    expect(text({ ...daily, lastError: "Disk full" })).toContain("says what went wrong");
  });
});
