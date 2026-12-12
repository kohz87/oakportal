import { describe, expect, it } from "vitest";
import { completionMailPending } from "./completion-mail-pending";

const now = new Date("2026-12-12T02:10:00Z");
type Input = Parameters<typeof completionMailPending>[0];
const envelope = (patch: Record<string, unknown> = {}) =>
  ({
    status: "COMPLETED",
    pdfGenerationStatus: "COMPLETED",
    completedAt: new Date("2026-12-12T02:09:00Z"),
    recipients: [{ id: "r1", name: "Ann Lee", email: "ann@example.test", type: "SIGNER", documentIds: ["d1"] }],
    documents: [{ id: "d1", visibility: "EVERYONE" }],
    completionCopyEmails: ["Office@example.test"],
    notifySignersOnCompletion: true,
    copyCcOnCompletion: true,
    events: [],
    sender: null,
    ...patch,
  }) as unknown as Input;
const toAnn = { mail: "completion", action: "EMAIL_SENT", recipientId: "r1" };
const toOffice = { mail: "completion", action: "EMAIL_FAILED", recipientId: null, to: "Office@example.test" };

describe("completionMailPending", () => {
  it("waits while a recently completed envelope lacks a result for a planned email", () => {
    expect(completionMailPending(envelope(), now)).toBe(true);
    expect(completionMailPending(envelope({ events: [toAnn] }), now)).toBe(true);
  });

  it("stops once every planned email has a result, sent or failed", () => {
    expect(completionMailPending(envelope({ events: [toAnn, toOffice] }), now)).toBe(false);
  });

  it("never waits for an envelope completed more than a quarter hour ago", () => {
    expect(completionMailPending(envelope({ completedAt: new Date("2026-12-12T01:54:00Z") }), now)).toBe(false);
  });

  it("does not wait while the files are not made, or when no email is planned", () => {
    expect(completionMailPending(envelope({ pdfGenerationStatus: "PROCESSING" }), now)).toBe(false);
    expect(completionMailPending(envelope({ notifySignersOnCompletion: false, completionCopyEmails: [] }), now)).toBe(false);
  });

  it("waits for the sender's own email, unless the run recorded that there was none to send", () => {
    const sender = { name: "Priya Nair", email: "priya@example.test" };
    const toSender = { mail: "completion", action: "EMAIL_SENT", recipientId: null, to: "priya@example.test" };
    expect(completionMailPending(envelope({ sender, events: [toAnn, toOffice] }), now)).toBe(true);
    expect(completionMailPending(envelope({ sender, events: [toAnn, toOffice, toSender] }), now)).toBe(false);
    for (const flag of ["noSender", "senderUnknown"]) {
      const none = { mail: "completion", action: "EMAIL_FAILED", recipientId: null, [flag]: true };
      expect(completionMailPending(envelope({ sender, events: [toAnn, toOffice, none] }), now)).toBe(false);
    }
  });
});
