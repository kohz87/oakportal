import { describe, expect, it } from "vitest";
import { withRelativeDates } from "./with-relative-dates";

// 12 Dec 2026, noon in Singapore.
const NOW = new Date("2026-12-12T04:00:00Z");

// One listed envelope as the service returns it; only what the screen text is made from is set.
const written = (status: string, followUp: Record<string, unknown> = {}, access = { canEdit: true, canOpenWizard: true }) => {
  const row = {
    id: "e1", title: "Lantern pack", status, documentCount: 0,
    followUp: { signingOrder: "PARALLEL", signers: [], lastActivity: null, stage: null, expiresAt: null, nextReminderAt: null, canRemind: false, documents: [], ...followUp },
  };
  return withRelativeDates([row] as never, access, NOW)[0]!;
};

describe("withRelativeDates", () => {
  it("opens the wizard only for a draft, and only for someone who can use it", () => {
    expect(written("DRAFT")).toMatchObject({ opensWizard: true, action: "continue" });
    expect(written("DRAFT", {}, { canEdit: true, canOpenWizard: false })).toMatchObject({ opensWizard: false, action: "view" });
    expect(written("SENT")).toMatchObject({ opensWizard: false });
  });

  it("marks an open envelope that expires within three Singapore days as due soon", () => {
    const soon = (expiresAt: string, status = "SENT") => written(status, { expiresAt: new Date(expiresAt) }).expiresAt!.soon;
    expect(soon("2026-12-15T15:00:00Z")).toBe(true);
    expect(soon("2026-12-15T16:30:00Z")).toBe(false);
    expect(soon("2026-12-12T03:00:00Z")).toBe(false);
  });

  it("shows no expiry once an envelope is completed, declined or voided, and keeps an expired one's date", () => {
    const expiry = (status: string) => written(status, { expiresAt: new Date("2026-12-13T02:00:00Z") }).expiresAt;
    for (const status of ["COMPLETED", "DECLINED", "VOIDED"]) expect(expiry(status)).toBeNull();
    expect(expiry("EXPIRED")).toEqual({ text: "13 Dec 26", soon: false });
    for (const status of ["DRAFT", "SENT", "IN_PROGRESS"]) expect(expiry(status)?.text).toBe("13 Dec 26");
  });

  it("writes the date that matches the status, and nothing for a draft", () => {
    expect(written("VOIDED", { stage: { kind: "voided", at: new Date("2026-12-05T02:00:00Z") } }).stageAt).toBe("Voided 5 Dec 26");
    expect(written("SENT", { stage: { kind: "sent", at: new Date("2026-12-03T02:00:00Z") } }).stageAt).toBe("Sent 3 Dec 26");
    expect(written("DRAFT").stageAt).toBeNull();
  });

  it("gives the last activity as a short date with the whole event as its hover text", () => {
    const lastActivity = { action: "VIEWED", change: null, name: "Ken Lim", at: new Date("2026-12-11T02:00:00Z") };
    expect(written("SENT", { lastActivity }).lastActivity).toEqual({ date: "11 Dec 26", title: "Viewed by Ken Lim · 11 Dec 2026, 10:00" });
  });

  it("gives the next reminder date, or nothing", () => {
    expect(written("SENT", { nextReminderAt: new Date("2026-12-13T02:00:00Z") }).nextReminder).toBe("13 Dec 26");
    expect(written("SENT").nextReminder).toBeNull();
  });
});
