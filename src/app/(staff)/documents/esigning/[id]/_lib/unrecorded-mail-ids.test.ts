import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "./envelope-types";
import { unrecordedMailIds } from "./unrecorded-mail-ids";

const AT = new Date("2026-12-24T02:00:00Z");
const event = (action: string, extra: object = {}) => ({ action, recipientId: "r1", mail: null, createdAt: AT, ...extra }) as unknown as EnvelopeView["events"][number];
const due = event("SENT", { mailDue: true });
const after = (...events: ReturnType<typeof event>[]) => [...unrecordedMailIds([due, ...events])];

describe("unrecordedMailIds", () => {
  it("names a signer whose invitation was due and has no outcome", () => {
    expect(after()).toEqual(["r1"]);
    expect(after(event("EMAIL_SENT", { recipientId: "r2", mail: "invite" }))).toEqual(["r1"]);
  });

  it("says nothing of a link that was shared, or of an envelope sent before outcomes were recorded", () => {
    expect([...unrecordedMailIds([event("SENT")])]).toEqual([]);
    expect([...unrecordedMailIds([event("SENT", { recipientId: null, mailDue: true })])]).toEqual([]);
  });

  it("any outcome of the invitation is a record: sent, doubtful, failed, or email not set up", () => {
    for (const outcome of [event("EMAIL_SENT", { mail: "invite" }), event("EMAIL_SENT", { mail: "invite", maybeSent: true }), event("EMAIL_FAILED", { mail: "invite" }), event("EMAIL_FAILED", { mail: "invite", notEmailed: true })]) {
      expect(after(outcome)).toEqual([]);
    }
  });

  it("a later mail is one too, unless it never left; so is the signer using the link", () => {
    for (const action of ["LINK_RESENT", "MANUAL_REMINDER_SENT", "REMINDER_SENT", "VIEWED", "CONSENTED", "SIGNED"]) expect(after(event(action))).toEqual([]);
    expect(after(event("EMAIL_FAILED", { mail: "resend", notEmailed: true }))).toEqual(["r1"]);
    expect(after(event("LINK_RESENT", { handedOver: true }))).toEqual(["r1"]);
    expect(after(event("EMAIL_SENT", { mail: "completion" }))).toEqual(["r1"]);
  });

  it("leaves out a link just made, whose email may be on its way", () => {
    expect([...unrecordedMailIds([due], AT)]).toEqual([]);
    expect([...unrecordedMailIds([due], new Date(AT.getTime() + 1))]).toEqual(["r1"]);
  });
});
