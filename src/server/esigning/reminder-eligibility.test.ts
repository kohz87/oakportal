import { describe, expect, it } from "vitest";
import { reminderEligibility, type ReminderCandidate } from "./reminder-eligibility";

const now = new Date("2026-12-12T02:00:00Z");
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000);
const base = (id: string, status: string, extra: Partial<ReminderCandidate> = {}): ReminderCandidate => ({
  id,
  name: "Name " + id,
  email: id + "@kopi.example",
  status,
  lastReminderAt: null,
  signingOrder: null,
  signingGroup: null,
  ...extra,
});

describe("reminderEligibility", () => {
  it("skips each signer for its own reason, in order", () => {
    const plan = reminderEligibility(
      [
        base("signed", "SIGNED"),
        base("declined", "DECLINED"),
        base("queued", "QUEUED"),
        base("noemail", "NOTIFIED", { email: null }),
        base("recent", "NOTIFIED", { lastReminderAt: minutesAgo(10) }),
      ],
      now,
      "PARALLEL",
    );
    expect(plan.send).toEqual([]);
    expect(plan.skipped.map((entry) => [entry.id, entry.reason])).toEqual([
      ["signed", "Already signed"],
      ["declined", "Declined"],
      ["queued", "Link not sent yet"],
      ["noemail", "No email address"],
      ["recent", "Emailed in the last hour"],
    ]);
  });

  it("says who a queued signer waits for, and only when the order makes them wait", () => {
    const signers = [base("a", "NOTIFIED", { signingOrder: 1 }), base("b", "QUEUED", { signingOrder: 2 })];
    const reason = (mode: string) => reminderEligibility(signers, now, mode).skipped.find((entry) => entry.id === "b")?.reason;
    expect(reason("SEQUENTIAL")).toBe("Waiting for Name a");
    expect(reason("PARALLEL")).toBe("Link not sent yet");
  });

  it("sends a viewed signer reminded 61 minutes ago", () => {
    const plan = reminderEligibility([base("viewed", "VIEWED", { lastReminderAt: minutesAgo(61) })], now, "PARALLEL");
    expect(plan.send).toEqual([{ id: "viewed", name: "Name viewed", email: "viewed@kopi.example" }]);
    expect(plan.skipped).toEqual([]);
  });

  it("skips a signer reminded 59 minutes ago, with the time they can be reminded again", () => {
    const last = minutesAgo(59);
    const plan = reminderEligibility([base("soon", "VIEWED", { lastReminderAt: last })], now, "PARALLEL");
    expect(plan.send).toEqual([]);
    expect(plan.skipped).toEqual([expect.objectContaining({ id: "soon", reason: "Emailed in the last hour", nextAt: new Date(last.getTime() + 60 * 60_000) })]);
  });
});
