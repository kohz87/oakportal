import { describe, expect, it } from "vitest";
import { completionMailLines } from "./completion-mail-lines";
import type { EnvelopeView } from "./envelope-types";

const recipients = [
  { id: "r1", name: "Ann Lee", email: "ann@example.test", type: "SIGNER", documentIds: ["d1"] },
  { id: "r2", name: "Ben Tan", email: "ben@example.test", type: "SIGNER", documentIds: ["d1"] },
  { id: "r3", name: "Cy Lim", email: "cy@example.test", type: "CC", documentIds: ["d1"] },
];
const documents = [{ id: "d1", visibility: "EVERYONE" }];
const base = {
  status: "COMPLETED",
  events: [] as EnvelopeView["events"],
  recipients,
  documents,
  completionCopyEmails: [] as string[],
  notifySignersOnCompletion: true,
  copyCcOnCompletion: true,
} as unknown as Parameters<typeof completionMailLines>[0];
const mailEvent = (patch: Record<string, unknown>) =>
  ({ action: "EMAIL_SENT", mail: "completion", recipientId: null, createdAt: new Date("2026-12-12T02:00:00Z"), change: null, ...patch }) as unknown as EnvelopeView["events"][number];

describe("completionMailLines", () => {
  it("groups each person's latest completion email outcome", () => {
    const lines = completionMailLines({
      ...base,
      events: [
        mailEvent({ recipientId: "r1" }),
        mailEvent({ recipientId: "r2", action: "EMAIL_FAILED" }),
        mailEvent({ recipientId: "r3", maybeSent: true }),
        mailEvent({ to: "office@example.test", action: "EMAIL_FAILED", notEmailed: true }),
      ],
    });
    expect(lines).toEqual([
      "Completion emails sent to Ann Lee.",
      "Completion emails could not be sent to Ben Tan.",
      "Completion emails may have been sent to Cy Lim.",
      "No completion email was sent to office@example.test: email is not set up here.",
    ]);
  });

  it("tells staff once that no download links could be made", () => {
    const lines = completionMailLines({ ...base, events: [mailEvent({ recipientId: "r1", noLinks: true }), mailEvent({ recipientId: "r2", noLinks: true })] });
    expect(lines).toEqual([
      "Completion emails sent to Ann Lee, Ben Tan.",
      "No download links could be made, because no public address is set up: send the signed files another way.",
    ]);
  });

  it("names an extra address by its address", () => {
    const lines = completionMailLines({ ...base, events: [mailEvent({ to: "extra@example.test", action: "EMAIL_FAILED" })] });
    expect(lines).toEqual(["Completion emails could not be sent to extra@example.test."]);
  });

  it("uses the latest outcome for a person who was mailed again", () => {
    const lines = completionMailLines({
      ...base,
      events: [mailEvent({ recipientId: "r2", action: "EMAIL_FAILED" }), mailEvent({ recipientId: "r2" })],
    });
    expect(lines).toEqual(["Completion emails sent to Ben Tan."]);
  });

  it("claims nothing for an older envelope with no completion mail events, when mail is planned", () => {
    expect(completionMailLines({ ...base, events: [mailEvent({ mail: "invite", recipientId: "r1" })] })).toEqual([]);
  });

  it("says nothing is planned when every switch is off", () => {
    expect(completionMailLines({ ...base, notifySignersOnCompletion: false, copyCcOnCompletion: false })).toEqual([
      "No completion emails are planned for signers or people in CC.",
    ]);
  });

  it("says in its own words that no mail went to a sender who is no longer active, not that it failed", () => {
    const lines = completionMailLines({ ...base, events: [mailEvent({ recipientId: "r2" }), mailEvent({ action: "EMAIL_FAILED", noSender: true })] });
    expect(lines).toEqual(["Completion emails sent to Ben Tan.", "No completion email went to the sender: that person is no longer active or has no email address."]);
  });

  it("names the sender for their own copy instead of showing the address", () => {
    const lines = completionMailLines({ ...base, sender: { name: "Priya Nair", email: "Priya@kopi.example" }, events: [mailEvent({ to: "priya@kopi.example" })] });
    expect(lines).toEqual(["Completion emails sent to Priya Nair."]);
  });

  it("says the sender's copy was not sent when the sender could not be looked up", () => {
    const lines = completionMailLines({ ...base, events: [mailEvent({ action: "EMAIL_FAILED", senderUnknown: true })] });
    expect(lines).toEqual(["The sender's own completion email was not sent: the sender could not be looked up."]);
  });

  it("shows nothing before the envelope is completed", () => {
    expect(completionMailLines({ ...base, status: "SENT", events: [mailEvent({ recipientId: "r1" })] })).toEqual([]);
  });
});
