import { describe, expect, it } from "vitest";
import { buildSystemNotices } from "./build-system-notices";

describe("buildSystemNotices", () => {
  it("says nothing when mail sends and the scheduler runs", () => {
    expect(buildSystemNotices({ mailMode: "smtp", schedulerOn: true })).toEqual([]);
  });
  it("explains outbox mode and a stopped scheduler", () => {
    const notices = buildSystemNotices({ mailMode: "outbox", schedulerOn: false });
    expect(notices.map((notice) => notice.id)).toEqual(["mail-outbox", "scheduler-off"]);
    expect(notices[0]!.text).toMatch(/nothing is emailed/i);
    for (const notice of notices) expect(notice.title + " " + notice.text).not.toMatch(/MAIL_MODE|SCHEDULER_ENABLED|\b[A-Z]+_[A-Z_]+\b|=smtp/);
    expect(notices[1]!.text).toMatch(/reminders/i);
  });
  it("flags a mail mode that cannot be read", () => {
    expect(buildSystemNotices({ mailMode: "invalid", schedulerOn: true }).map((notice) => notice.id)).toEqual(["mail-invalid"]);
  });
});
