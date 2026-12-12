import { describe, expect, it } from "vitest";
import {
  envelopeNextReminder,
  type NextReminderInput,
} from "./envelope-next-reminder";

const now = new Date("2026-12-12T04:00:00Z");
const signer: NextReminderInput["signers"][number] = {
  id: "s1",
  status: "NOTIFIED",
  email: "mei@example.test",
  hasLink: true,
  lastReminderAt: null,
  updatedAt: new Date("2026-12-10T02:00:00Z"),
};

// The base case: an open envelope, every three days, with one signer waiting, who can be emailed.
function input(
  change: Partial<NextReminderInput> = {},
  envelope: Partial<NextReminderInput["envelope"]> = {},
): NextReminderInput {
  return {
    now,
    envelope: {
      status: "SENT",
      deliveryMethod: "EMAIL",
      expiresAt: null,
      reminderFrequencyDays: 3,
      reminderMaxCount: null,
      expiryWarningDays: null,
      ...envelope,
    },
    signers: [signer],
    history: new Map(),
    unsentOnce: new Set(),
    linksAvailable: true,
    ...change,
  };
}

const NEXT = new Date("2026-12-13T02:00:00Z");

describe("envelopeNextReminder", () => {
  it("gives the next run the daily job would email the signer", () => {
    expect(envelopeNextReminder(input())).toEqual(NEXT);
  });

  it("gives null for an envelope that is not open, not emailed, or without links", () => {
    expect(
      envelopeNextReminder(input({}, { deliveryMethod: "SHARE_LINK" })),
    ).toBeNull();
    expect(envelopeNextReminder(input({}, { status: "COMPLETED" }))).toBeNull();
    expect(envelopeNextReminder(input({}, { status: "EXPIRED" }))).toBeNull();
    expect(
      envelopeNextReminder(
        input({}, { reminderFrequencyDays: null, expiryWarningDays: null }),
      ),
    ).toBeNull();
    expect(
      envelopeNextReminder(
        input({}, { reminderFrequencyDays: 0, expiryWarningDays: 0 }),
      ),
    ).toBeNull();
    expect(envelopeNextReminder(input({ linksAvailable: false }))).toBeNull();
    expect(
      envelopeNextReminder(
        input({}, { expiresAt: new Date("2026-12-12T00:00:00Z") }),
      ),
    ).toBeNull();
    expect(
      envelopeNextReminder(
        input({}, { expiresAt: new Date("2026-12-12T23:00:00Z") }),
      ),
    ).toBeNull();
  });

  it("leaves out a signer who cannot be reminded", () => {
    const withSigner = (change: Partial<typeof signer>) =>
      envelopeNextReminder(input({ signers: [{ ...signer, ...change }] }));
    expect(withSigner({ status: "QUEUED" })).toBeNull();
    expect(withSigner({ status: "SIGNED" })).toBeNull();
    expect(withSigner({ status: "DECLINED" })).toBeNull();
    expect(withSigner({ email: null })).toBeNull();
    expect(withSigner({ hasLink: false })).toBeNull();
  });

  it("gives the earliest of several signers, whichever comes first", () => {
    const later = {
      ...signer,
      id: "s2",
      updatedAt: new Date("2026-12-12T02:00:00Z"),
    };
    expect(envelopeNextReminder(input({ signers: [signer, later] }))).toEqual(
      NEXT,
    );
    expect(envelopeNextReminder(input({ signers: [later, signer] }))).toEqual(
      NEXT,
    );
  });

  it("gives null once a signer has used up the limit", () => {
    const history = new Map([["s1", { regularCount: 1, expirySent: false }]]);
    expect(
      envelopeNextReminder(input({ history }, { reminderMaxCount: 1 })),
    ).toBeNull();
  });

  it("gives no regular reminder to a signer whose only reminder went unsent, unless there is a limit", () => {
    const unsentOnce = new Set(["s1"]);
    expect(envelopeNextReminder(input({ unsentOnce }))).toBeNull();
    expect(
      envelopeNextReminder(input({ unsentOnce }, { reminderMaxCount: 5 })),
    ).toEqual(NEXT);
  });

  it("gives the expiry reminder for a signer whose regular reminders are off by an unsent once", () => {
    const expiresAt = new Date("2026-12-20T02:00:00Z");
    const envelope = {
      reminderFrequencyDays: null,
      expiryWarningDays: 3,
      expiresAt,
    };
    expect(
      envelopeNextReminder(input({ unsentOnce: new Set(["s1"]) }, envelope)),
    ).toEqual(new Date("2026-12-17T02:00:00Z"));
  });

  it("gives the expiry reminder alone, and none once it has been sent", () => {
    const expiresAt = new Date("2026-12-20T02:00:00Z");
    const envelope = {
      reminderFrequencyDays: null,
      expiryWarningDays: 3,
      expiresAt,
    };
    expect(envelopeNextReminder(input({}, envelope))).toEqual(
      new Date("2026-12-17T02:00:00Z"),
    );
    const history = new Map([["s1", { regularCount: 0, expirySent: true }]]);
    expect(envelopeNextReminder(input({ history }, envelope))).toBeNull();
  });

  it("agrees with the job when the frequency is zero: a regular reminder is due on the next run", () => {
    const expiresAt = new Date("2026-12-20T02:00:00Z");
    expect(
      envelopeNextReminder(
        input(
          {},
          { reminderFrequencyDays: 0, expiryWarningDays: 3, expiresAt },
        ),
      ),
    ).toEqual(NEXT);
  });
});
