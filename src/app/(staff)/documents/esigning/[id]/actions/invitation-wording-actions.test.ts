import { beforeEach, describe, expect, it, vi } from "vitest";
import { previewRemindersAction } from "./preview-reminders-action";
import { remindSignersAction } from "./remind-signers-action";
import { resendRecipientAction } from "./resend-recipient-action";

const reminded = vi.hoisted(() => ({ count: 1, invited: ["Mei Ling Tan"] }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("../_lib/revalidate-envelope", () => ({ revalidateEnvelope: vi.fn() }));
vi.mock("@/server/esigning/remind-signers", () => ({
  remindSigners: async () => ({ reminded: reminded.count, emailFailed: [], maybeSent: [], skipped: [], invited: reminded.invited }),
}));
vi.mock("@/server/esigning/resend-to-recipient", () => ({
  resendToRecipient: async () => ({ url: "made-up", emailed: true, maybeSent: false, invitation: true }),
}));
vi.mock("@/server/esigning/preview-reminders", () => ({
  previewReminders: async () => ({ send: [{ id: "r1", name: "Mei Ling Tan", email: "mei.ling@kopi.example", invitation: true }], skipped: [] }),
}));

const form = new FormData();
form.set("envelopeId", "e1");
form.set("recipientId", "r1");

describe("envelope actions for a signer no earlier email reached", () => {
  beforeEach(() => {
    reminded.count = 1;
  });

  it("says before sending that they get the invitation", async () => {
    const preview = await previewRemindersAction("e1");
    expect(preview.ok && preview.send[0]).toBe("Mei Ling Tan · mei.ling@kopi.example · gets the invitation: no earlier email has reached them");
  });

  it("says an invitation went, not a reminder", async () => {
    expect(await remindSignersAction({ ok: true }, form)).toEqual({ ok: true, message: "Invitation sent to Mei Ling Tan, who had not received one." });
    reminded.count = 2;
    expect(await remindSignersAction({ ok: true }, form)).toEqual({ ok: true, message: "Reminder sent. Invitation sent to Mei Ling Tan, who had not received one." });
    expect(await resendRecipientAction({ ok: true }, form)).toEqual({ ok: true, message: "Invitation emailed: no earlier email had reached them." });
  });
});
