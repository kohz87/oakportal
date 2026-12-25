import { describe, expect, it } from "vitest";
import { cronIntervalMs } from "./cron-interval-ms";
import { judgeJobStatus } from "./judge-job-status";

const NOW = new Date("2026-11-28T10:00:00Z");
const ago = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000);
const DAY = 24 * 3_600_000;

describe("cronIntervalMs", () => {
  it("reads minutes, hourly and daily expressions", () => {
    expect(cronIntervalMs("*/30 * * * *")).toBe(30 * 60_000);
    expect(cronIntervalMs("11 * * * *")).toBe(3_600_000);
    expect(cronIntervalMs("17 3 * * *")).toBe(DAY);
  });
});

describe("judgeJobStatus", () => {
  it("is ok for a recent success", () => {
    expect(judgeJobStatus({ intervalMs: DAY, last: { status: "SUCCEEDED", startedAt: ago(5) }, firstRunAt: ago(99), now: NOW })).toBe("ok");
  });
  it("has problems when the last run did only part of its work, and is late first", () => {
    const last = { status: "SUCCEEDED" as const, detail: "Finished with problems: Read 1 of 2 mailboxes" };
    expect(judgeJobStatus({ intervalMs: DAY, last: { ...last, startedAt: ago(5) }, firstRunAt: ago(99), now: NOW })).toBe("problems");
    expect(judgeJobStatus({ intervalMs: DAY, last: { ...last, startedAt: ago(60) }, firstRunAt: ago(99), now: NOW })).toBe("late");
  });
  it("is late after two missed turns", () => {
    expect(judgeJobStatus({ intervalMs: DAY, last: { status: "SUCCEEDED", startedAt: ago(60) }, firstRunAt: ago(99), now: NOW })).toBe("late");
  });
  it("is failed when the last run failed", () => {
    expect(judgeJobStatus({ intervalMs: DAY, last: { status: "FAILED", startedAt: ago(1) }, firstRunAt: ago(99), now: NOW })).toBe("failed");
  });
  it("waits for a new system and flags an old one that never ran the job", () => {
    expect(judgeJobStatus({ intervalMs: DAY, last: null, firstRunAt: ago(2), now: NOW })).toBe("waiting");
    expect(judgeJobStatus({ intervalMs: DAY, last: null, firstRunAt: null, now: NOW })).toBe("waiting");
    expect(judgeJobStatus({ intervalMs: DAY, last: null, firstRunAt: ago(99), now: NOW })).toBe("late");
  });
});
