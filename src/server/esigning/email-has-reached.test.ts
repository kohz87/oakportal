import { describe, expect, it } from "vitest";
import { emailHasReached } from "./email-has-reached";

const event = (action: string, metadata: unknown = null) => ({ action, metadata });
const invited = event("SENT");
const failed = event("EMAIL_FAILED", { mail: "invite" });
const newAddress = event("CORRECTED", { change: "email" });

describe("emailHasReached", () => {
  it("counts an invitation that had no failure", () => {
    expect(emailHasReached([invited])).toBe(true);
  });

  it("does not count an invitation that failed, stayed in the outbox or may only have been sent", () => {
    expect(emailHasReached([])).toBe(false);
    expect(emailHasReached([invited, failed])).toBe(false);
    expect(emailHasReached([invited, event("EMAIL_FAILED", { mail: "invite", mailOff: true })])).toBe(false);
    expect(emailHasReached([invited, event("EMAIL_SENT", { mail: "invite", maybeSent: true })])).toBe(false);
    expect(emailHasReached([event("SENT", { mail: "resend" })])).toBe(false);
  });

  it("counts an invitation that was due only once it is recorded as sent", () => {
    const due = event("SENT", { mailDue: true });
    expect(emailHasReached([due])).toBe(false);
    expect(emailHasReached([due, event("EMAIL_SENT", { mail: "invite" })])).toBe(true);
    expect(emailHasReached([due, event("EMAIL_SENT", { mail: "invite", maybeSent: true })])).toBe(false);
  });

  it("counts a later reminder or resend that went out, and not one that did not", () => {
    for (const action of ["MANUAL_REMINDER_SENT", "REMINDER_SENT", "EXPIRY_REMINDER_SENT"]) {
      expect(emailHasReached([invited, failed, event(action)])).toBe(true);
      expect(emailHasReached([invited, failed, event(action, { emailed: false, mailOff: true })])).toBe(false);
    }
    expect(emailHasReached([invited, failed, event("LINK_RESENT", { emailed: true })])).toBe(true);
    expect(emailHasReached([invited, failed, event("LINK_RESENT", { emailed: false })])).toBe(false);
  });

  it("starts over when the address is corrected", () => {
    expect(emailHasReached([invited, event("MANUAL_REMINDER_SENT"), newAddress])).toBe(false);
    expect(emailHasReached([invited, newAddress, event("LINK_RESENT", { emailed: true })])).toBe(true);
  });
});
