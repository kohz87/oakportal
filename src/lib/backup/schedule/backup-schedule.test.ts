import { describe, expect, it } from "vitest";
import { cronToSchedule } from "./cron-to-schedule";
import { nextBackupRun } from "./next-backup-run";
import { parseTimeOfDay } from "./parse-time-of-day";
import { scheduleToCron } from "./schedule-to-cron";

describe("backup schedule", () => {
  it("writes daily and weekly cron patterns and reads them back", () => {
    expect(scheduleToCron("DAILY", { hour: 0, minute: 0 })).toBe("0 0 * * *");
    expect(scheduleToCron("WEEKLY", { hour: 2, minute: 30 })).toBe("30 2 * * 0");
    expect(cronToSchedule("30 2 * * 0")).toEqual({ frequency: "WEEKLY", hour: 2, minute: 30 });
    expect(cronToSchedule("0 0 * * *")).toEqual({ frequency: "DAILY", hour: 0, minute: 0 });
    expect(cronToSchedule("*/5 * * * *")).toBeNull();
  });

  it("parses HH:MM and rejects anything else", () => {
    expect(parseTimeOfDay("09:05")).toEqual({ hour: 9, minute: 5 });
    expect(parseTimeOfDay("24:00")).toBeNull();
    expect(parseTimeOfDay("9:05")).toBeNull();
    expect(parseTimeOfDay("12:60")).toBeNull();
  });

  it("finds the next daily run in Singapore time", () => {
    // 27 Nov 2026 10:00 UTC is 18:00 in Singapore; the next 09:00 Singapore run is 28 Nov 01:00 UTC.
    const next = nextBackupRun("DAILY", { hour: 9, minute: 0 }, new Date("2026-11-27T10:00:00Z"));
    expect(next.toISOString()).toBe("2026-11-28T01:00:00.000Z");
  });

  it("keeps the same time when the run is still ahead today", () => {
    // 27 Nov 2026 00:30 UTC is 08:30 in Singapore; a 09:00 run is later the same day.
    const next = nextBackupRun("DAILY", { hour: 9, minute: 0 }, new Date("2026-11-27T00:30:00Z"));
    expect(next.toISOString()).toBe("2026-11-27T01:00:00.000Z");
  });

  it("runs weekly only on Sundays", () => {
    // 27 Nov 2026 is a Friday. The next Sunday at 02:00 Singapore is 29 Nov 18:00 UTC.
    const next = nextBackupRun("WEEKLY", { hour: 2, minute: 0 }, new Date("2026-11-27T10:00:00Z"));
    expect(next.toISOString()).toBe("2026-11-28T18:00:00.000Z");
  });
});
