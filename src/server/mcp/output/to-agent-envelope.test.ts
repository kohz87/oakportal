import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "@/server/esigning/get-envelope";
import { toAgentEnvelope } from "./to-agent-envelope";

describe("toAgentEnvelope", () => {
  it("says a completion email was not sent, and gives no address or stored error", () => {
    const view = {
      documents: [],
      recipients: [],
      pdfGenerationError: "ENOENT /srv/private",
      events: [{ action: "EMAIL_SENT", createdAt: new Date(), recipientId: null, mail: "completion", maybeSent: false, notEmailed: true, noLinks: true, to: "copy@kopi.example" }],
    } as unknown as EnvelopeView;
    const out = toAgentEnvelope(view);
    expect(out.events[0]).toMatchObject({ action: "EMAIL_NOT_SENT", mail: "completion", notEmailed: true, noLinks: true });
    expect(JSON.stringify(out)).not.toContain("copy@kopi.example");
    expect(JSON.stringify(out)).not.toContain("/srv/private");
  });

  it("never says a link handed to staff was sent", () => {
    const view = { documents: [], recipients: [], events: [{ action: "LINK_RESENT", createdAt: new Date(), recipientId: "r1", mail: null, maybeSent: false, handedOver: true }] } as unknown as EnvelopeView;
    expect(toAgentEnvelope(view).events[0]!.action).toBe("LINK_GIVEN_TO_STAFF");
  });

  it("never says a reminder was sent when it was not emailed", () => {
    const event = (action: string, notEmailed?: true) => ({ action, createdAt: new Date(), recipientId: "r1", mail: null, maybeSent: false, notEmailed });
    const view = {
      documents: [],
      recipients: [],
      events: [event("REMINDER_SENT", true), event("EXPIRY_REMINDER_SENT", true), event("REMINDER_SENT")],
    } as unknown as EnvelopeView;
    const out = toAgentEnvelope(view).events;
    expect(out.map((e) => e.action)).toEqual(["REMINDER_NOT_EMAILED", "EXPIRY_REMINDER_NOT_EMAILED", "REMINDER_SENT"]);
    expect(out[0]).toMatchObject({ notEmailed: true });
  });

  it("says there was no sender to mail, so it does not read as a failed completion email", () => {
    const view = {
      documents: [],
      recipients: [],
      events: [{ action: "EMAIL_FAILED", createdAt: new Date(), recipientId: null, mail: "completion", maybeSent: false, noSender: true }],
    } as unknown as EnvelopeView;
    expect(toAgentEnvelope(view).events[0]).toMatchObject({ noSender: true });
  });

  it("says when the sender could not be looked up, which is why their copy was not sent", () => {
    const view = {
      documents: [],
      recipients: [],
      events: [{ action: "EMAIL_FAILED", createdAt: new Date(), recipientId: null, mail: "completion", maybeSent: false, senderUnknown: true }],
    } as unknown as EnvelopeView;
    expect(toAgentEnvelope(view).events[0]).toMatchObject({ senderUnknown: true });
  });
});
