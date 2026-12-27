import { describe, expect, it, vi } from "vitest";
import { loadEnvelopeFollowUps, type FollowUpContext, type FollowUpEnvelope } from "./load-envelope-follow-ups";

const NOW = new Date("2026-12-12T04:00:00Z");

const envelope = (id: string, changes: Partial<FollowUpEnvelope> = {}): FollowUpEnvelope => ({
  id, status: "SENT", signingOrder: "PARALLEL", deliveryMethod: "EMAIL", expiresAt: null, completedAt: null, voidedAt: null,
  reminderFrequencyDays: 3, reminderMaxCount: null, expiryWarningDays: null, ...changes,
});

const context: FollowUpContext = { now: NOW, documents: new Map(), dates: new Map(), linksAvailable: true, mailOff: true };

// A scoped client that answers with what it is given and counts its calls.
const fake = (recipients: object[], events: object[]) => {
  const recipientsFindMany = vi.fn(async () => recipients);
  const eventsFindMany = vi.fn(async (args: { distinct?: string[] }) => (args.distinct ? events : []));
  return { scoped: { esigningEnvelopeRecipient: { findMany: recipientsFindMany }, esigningEnvelopeEvent: { findMany: eventsFindMany } }, recipientsFindMany, eventsFindMany };
};

// The latest event of an open envelope, as the list reads it: what its metadata says about the mail comes along.
const latestOf = async (metadata: unknown, action = "EMAIL_SENT") => {
  const event = { envelopeId: "e1", action, metadata, recipientId: null, createdAt: new Date("2026-12-12T02:00:00Z") };
  const { scoped } = fake([], [event]);
  const result = await loadEnvelopeFollowUps(scoped as never, [envelope("e1")], context);
  return result.get("e1")!.lastActivity;
};

describe("loadEnvelopeFollowUps", () => {
  it("carries the kind of mail and the doubt about it", async () => {
    expect(await latestOf({ mail: "invite", maybeSent: true })).toMatchObject({ mail: "invite", maybeSent: true });
  });

  // Regression (third look, C): the list said "Link sent" where no email could take it.
  it("says a link was only made where email is not set up or the signer has no address, and else leaves it as it is", async () => {
    const shared = async (email: string | null, mailOff: boolean) => {
      const { scoped } = fake([{ id: "s1", envelopeId: "e1", name: "ZZ Tan", status: "NOTIFIED", signingOrder: 1, email }], [{ envelopeId: "e1", action: "SENT", metadata: null, recipientId: "s1", createdAt: NOW }]);
      return (await loadEnvelopeFollowUps(scoped as never, [envelope("e1")], { ...context, mailOff })).get("e1")!.lastActivity!.shared ?? false;
    };
    expect([await shared("zz@example.test", true), await shared(null, false), await shared("zz@example.test", false)]).toEqual([true, true, false]);
  });

  it("carries that an older resend only gave staff the link", async () => {
    expect(await latestOf({ emailed: false }, "LINK_RESENT")).toMatchObject({ handedOver: true });
  });

  it("reads each kind of data once for the whole page, not once per envelope", async () => {
    const { scoped, recipientsFindMany, eventsFindMany } = fake([], []);
    await loadEnvelopeFollowUps(scoped as never, [envelope("e1"), envelope("e2"), envelope("e3")], context);
    expect(recipientsFindMany).toHaveBeenCalledTimes(1);
    // The newest events, the past reminders and the unsent reminders.
    expect(eventsFindMany).toHaveBeenCalledTimes(3);
  });

  it("reads no reminder history for a page with nothing open, and still the newest event of each", async () => {
    const { scoped, eventsFindMany } = fake([], []);
    await loadEnvelopeFollowUps(scoped as never, [envelope("e1", { status: "COMPLETED" }), envelope("e2", { status: "DRAFT" })], context);
    expect(eventsFindMany).toHaveBeenCalledTimes(1);
  });

  const waiting = { id: "s1", envelopeId: "e1", name: "Ken Lim", status: "NOTIFIED", signingOrder: 1, email: "ken@example.test", lastReminderAt: null, updatedAt: NOW, accessTokenEncrypted: "made-up-secret" };
  const canRemind = async (signers: object[], extra: Partial<Parameters<typeof envelope>[1]> = {}, more: object = {}) => {
    const { scoped } = fake(signers as never, []);
    return (await loadEnvelopeFollowUps(scoped as never, [envelope("e1", extra)], { ...context, ...more })).get("e1")!.canRemind;
  };

  it("offers a reminder whether or not an email could go out: the dialog then offers the link", async () => {
    expect(await canRemind([waiting], {}, { mailOff: true })).toBe(true);
    expect(await canRemind([waiting], {}, { mailOff: false, linksAvailable: false })).toBe(true);
    expect(await canRemind([waiting], { deliveryMethod: "SHARE_LINK" })).toBe(true);
    expect(await canRemind([{ ...waiting, status: "VIEWED", email: null }])).toBe(true);
  });

  it("offers none when nobody is waiting to sign, or the envelope is over", async () => {
    expect(await canRemind([{ ...waiting, status: "SIGNED" }])).toBe(false);
    expect(await canRemind([{ ...waiting, status: "QUEUED" }])).toBe(false);
    expect(await canRemind([waiting], { status: "EXPIRED" })).toBe(false);
  });

  it("never carries a signer's link token or email address", async () => {
    const signer = { id: "s1", envelopeId: "e1", name: "Ken Lim", status: "NOTIFIED", signingOrder: 1, email: "ken@example.test", lastReminderAt: null, updatedAt: NOW, accessTokenEncrypted: "made-up-secret" };
    const { scoped } = fake([signer], []);
    const result = await loadEnvelopeFollowUps(scoped as never, [envelope("e1")], context);
    const json = JSON.stringify(result.get("e1"));
    expect(json).toContain("Ken Lim");
    expect(json).not.toContain("made-up-secret");
    expect(json).not.toContain("ken@example.test");
  });
});
