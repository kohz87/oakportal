import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "./envelope-types";
import { completionMailOutcomes } from "./completion-mail-outcomes";

type Event = EnvelopeView["events"][number];

function completionEvent(partial: Partial<Event> & { action: string }): Event {
  return { createdAt: new Date("2026-12-12T00:00:00Z"), recipientId: "r1", change: null, mail: "completion", maybeSent: false, ...partial } as Event;
}

const recipients = [
  { id: "r1", name: "Ada Tan", type: "SIGNER", documentIds: [] },
  { id: "r2", name: "Ben Lim", type: "SIGNER", documentIds: [] },
  { id: "r3", name: "Cy Goh", type: "CC", documentIds: [] },
] as unknown as EnvelopeView["recipients"];

function envelope(events: Event[], overrides: Partial<EnvelopeView> = {}) {
  return {
    events,
    recipients,
    documents: [],
    completionCopyEmails: [],
    notifySignersOnCompletion: true,
    copyCcOnCompletion: false,
    sender: null,
    ...overrides,
  } as Pick<EnvelopeView, "events" | "recipients" | "documents" | "completionCopyEmails" | "notifySignersOnCompletion" | "copyCcOnCompletion" | "sender">;
}

describe("completionMailOutcomes", () => {
  it("sorts each person into one bucket by their latest mail", () => {
    const out = completionMailOutcomes(
      envelope([
        completionEvent({ action: "EMAIL_FAILED", recipientId: "r1" }),
        completionEvent({ action: "EMAIL_SENT", recipientId: "r1" }),
        completionEvent({ action: "EMAIL_SENT", recipientId: "r2", maybeSent: true }),
        completionEvent({ action: "EMAIL_FAILED", recipientId: "r3", notEmailed: true }),
      ]),
    );
    expect(out.recorded).toBe(true);
    expect(out.sent).toEqual(["Ada Tan"]);
    expect(out.maybeSent).toEqual(["Ben Lim"]);
    expect(out.notEmailed).toEqual(["Cy Goh"]);
    expect(out.failed).toEqual([]);
  });

  it("names a person by address when no recipient is known", () => {
    const out = completionMailOutcomes(envelope([completionEvent({ action: "EMAIL_SENT", recipientId: null, to: "ops@example.test" })]));
    expect(out.sent).toEqual(["ops@example.test"]);
  });

  it("reports a failed mail and missing links", () => {
    const out = completionMailOutcomes(envelope([completionEvent({ action: "EMAIL_FAILED", recipientId: "r2", noLinks: true })]));
    expect(out.failed).toEqual(["Ben Lim"]);
    expect(out.noLinks).toBe(true);
  });

  it("says nothing is recorded for an old envelope, and counts what is planned", () => {
    const withMail = recipients.map((r) => ({ ...r, email: r.id + "@example.test", documentIds: ["d1"] }));
    const documents = [{ id: "d1" }] as unknown as EnvelopeView["documents"];
    const none = completionMailOutcomes(envelope([], { recipients: withMail, documents }));
    expect(none.recorded).toBe(false);
    // The two signers; the CC person is not set to get a copy.
    expect(none.planned).toBe(2);
  });

  it("notes a sender who could not be mailed, apart from the mails that failed", () => {
    for (const [flag, note] of [
      ["noSender", "Not sent: the sender is no longer active or has no email address."],
      ["senderUnknown", "Not sent: the sender could not be looked up."],
    ] as const) {
      const out = completionMailOutcomes(envelope([completionEvent({ action: "EMAIL_FAILED", recipientId: null, [flag]: true })]));
      expect(out.senderNotes).toEqual([note]);
      expect(out.failed).toEqual([]);
      expect(out.recorded).toBe(false);
    }
  });

  it("names the sender for their own copy instead of showing the address", () => {
    const out = completionMailOutcomes(
      envelope([completionEvent({ action: "EMAIL_SENT", recipientId: null, to: "priya@example.test" })], {
        sender: { name: "Priya Nair", email: "Priya@example.test" },
      }),
    );
    expect(out.sent).toEqual(["Priya Nair"]);
  });

  it("does not count the sender's copy as planned, so an older envelope is not said to be missing it", () => {
    const out = completionMailOutcomes(envelope([], { recipients: [], sender: { name: "Priya Nair", email: "priya@example.test" } }));
    expect(out.planned).toBe(0);
  });
});
