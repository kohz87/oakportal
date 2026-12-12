import { describe, expect, it, vi } from "vitest";
import { remindSignersAction } from "./remind-signers-action";
import { resendRecipientAction } from "./resend-recipient-action";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("../_lib/revalidate-envelope", () => ({ revalidateEnvelope: vi.fn() }));
vi.mock("@/server/esigning/remind-signers", () => ({
  remindSigners: async () => ({ reminded: 0, emailFailed: [], maybeSent: [], skipped: [], notEmailed: ["Mei Ling Tan"] }),
}));
vi.mock("@/server/esigning/resend-to-recipient", () => ({
  resendToRecipient: async () => ({ url: "made-up", emailed: false, maybeSent: false, mailOff: true }),
}));

const form = new FormData();
form.set("envelopeId", "e1");
form.set("recipientId", "r1");

describe("envelope actions where email is not set up", () => {
  it("never says a reminder was sent", async () => {
    const state = await remindSignersAction({ ok: true }, form);
    expect(state).toMatchObject({ ok: true, message: expect.stringContaining("Nothing was emailed to Mei Ling Tan") });
  });

  it("never says a link was emailed again", async () => {
    expect(await resendRecipientAction({ ok: true }, form)).toEqual({ ok: true, message: "Nothing was emailed: email is not set up here. Copy the link from the Signers list." });
  });
});
