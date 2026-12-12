import { describe, expect, it } from "vitest";
import { loadEnvelopeFollowUps } from "./load-envelope-follow-ups";

// The latest event of an open envelope, as the list reads it: what its metadata says about the mail comes along.
const latestOf = async (metadata: unknown, action = "EMAIL_SENT") => {
  const event = { envelopeId: "e1", action, metadata, recipientId: null, createdAt: new Date("2026-12-12T02:00:00Z") };
  const scoped = {
    esigningEnvelopeRecipient: { findMany: async () => [] },
    esigningEnvelopeEvent: { findMany: async () => [event] },
  };
  const result = await loadEnvelopeFollowUps(scoped as never, [{ id: "e1", status: "SENT", signingOrder: "PARALLEL" }]);
  return result.get("e1")!.lastActivity;
};

describe("loadEnvelopeFollowUps", () => {
  it("carries the kind of mail and the doubt about it", async () => {
    expect(await latestOf({ mail: "invite", maybeSent: true })).toMatchObject({ mail: "invite", maybeSent: true });
  });

  it("carries that an older resend only gave staff the link", async () => {
    expect(await latestOf({ emailed: false }, "LINK_RESENT")).toMatchObject({ handedOver: true });
  });
});
