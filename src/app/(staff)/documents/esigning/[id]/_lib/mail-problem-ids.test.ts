import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "./envelope-types";
import { mailProblemIds } from "./mail-problem-ids";

type Event = EnvelopeView["events"][number];

function event(partial: Partial<Event> & { action: string }): Event {
  return { createdAt: new Date("2026-12-01T00:00:00Z"), recipientId: "r1", change: null, mail: null, maybeSent: false, ...partial } as Event;
}

const invite = { mail: "invite" as const };
const resend = { mail: "resend" as const };

describe("mailProblemIds", () => {
  it("a failed signing mail is failed", () => {
    const { failed, maybeSent } = mailProblemIds([event({ action: "EMAIL_FAILED", ...invite })]);
    expect([...failed]).toEqual(["r1"]);
    expect(maybeSent.size).toBe(0);
  });

  it("a failed mail that was not sent (email not set up) is not a failure here", () => {
    const { failed } = mailProblemIds([event({ action: "EMAIL_FAILED", ...invite, notEmailed: true })]);
    expect(failed.size).toBe(0);
  });

  it("a send that may have gone out is maybe sent, and clears a failure", () => {
    const { failed, maybeSent } = mailProblemIds([
      event({ action: "EMAIL_FAILED", ...invite }),
      event({ action: "LINK_RESENT", ...resend, maybeSent: true }),
    ]);
    expect(failed.size).toBe(0);
    expect([...maybeSent]).toEqual(["r1"]);
  });

  it("a later send that worked clears a failure, as does a changed address", () => {
    const afterResend = mailProblemIds([event({ action: "EMAIL_FAILED", ...invite }), event({ action: "LINK_RESENT", ...resend })]);
    expect(afterResend.failed.size).toBe(0);
    const afterEmail = mailProblemIds([event({ action: "EMAIL_FAILED", ...invite }), event({ action: "CORRECTED", change: "email" })]);
    expect(afterEmail.failed.size).toBe(0);
  });

  it.each(["CONSENTED", "ACCESS_CODE_SENT", "VIEWED"] as const)("the signer using the link (%s) clears a problem", (action) => {
    expect(mailProblemIds([event({ action: "EMAIL_FAILED", ...invite }), event({ action })]).failed.size).toBe(0);
    expect(mailProblemIds([event({ action: "LINK_RESENT", ...resend, maybeSent: true }), event({ action })]).maybeSent.size).toBe(0);
  });

  it("a failure after the signer used the link counts again", () => {
    const later = mailProblemIds([event({ action: "CONSENTED" }), event({ action: "EMAIL_FAILED", mail: "reminder" })]);
    expect([...later.failed]).toEqual(["r1"]);
  });

  it("a reminder that is sent by the job clears a failure", () => {
    const { failed } = mailProblemIds([event({ action: "EMAIL_FAILED", mail: "reminder" }), event({ action: "REMINDER_SENT", mail: "reminder" })]);
    expect(failed.size).toBe(0);
  });

  it("ignores completion and decline mail and events with no signer", () => {
    const { failed, maybeSent } = mailProblemIds([
      event({ action: "EMAIL_FAILED", mail: "completion" }),
      event({ action: "EMAIL_FAILED", mail: "decline" }),
      event({ action: "EMAIL_FAILED", ...invite, recipientId: null }),
    ]);
    expect(failed.size).toBe(0);
    expect(maybeSent.size).toBe(0);
  });
});
