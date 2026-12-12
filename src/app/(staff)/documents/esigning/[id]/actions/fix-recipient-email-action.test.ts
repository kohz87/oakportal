import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError } from "@/lib/errors";
import { fixRecipientEmailAction } from "./fix-recipient-email-action";

const svc = vi.hoisted(() => ({ fixEmailAndResend: vi.fn() }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/esigning/fix-email-and-resend", () => ({ fixEmailAndResend: svc.fixEmailAndResend }));
vi.mock("../_lib/revalidate-envelope", () => ({ revalidateEnvelope: vi.fn() }));

const NAME = "Mei Ling Tan";
const base = {
  recipientId: "r1", name: NAME, email: "mei.ling.tan@kopi.example", byEmail: false,
  newLink: true, oldLinkDead: true, oldLinkWorks: false, changed: true,
};

function fixForm(): FormData {
  const form = new FormData();
  form.set("envelopeId", "e1");
  form.set("recipientId", "r1");
  form.set("email", "mei.ling.tan@kopi.example");
  return form;
}

const idle = { ok: true as const };

describe("fixRecipientEmailAction", () => {
  beforeEach(() => svc.fixEmailAndResend.mockReset());

  it("offers Copy new link for the signer when a manual link changed and the old one is dead, and does not say sent again", async () => {
    svc.fixEmailAndResend.mockResolvedValueOnce({ ...base, kind: "share" });
    const state = await fixRecipientEmailAction(idle, fixForm());
    expect(state).toMatchObject({ ok: true, warning: true, copy: { label: "Copy new link for " + NAME } });
    expect((state as { message?: string }).message ?? "").not.toContain("sent again");
  });

  it("keeps the email saved and says the old link no longer works when the mail failed, and offers the copy", async () => {
    svc.fixEmailAndResend.mockResolvedValueOnce({ ...base, kind: "failed", byEmail: true });
    const state = await fixRecipientEmailAction(idle, fixForm());
    expect(state.ok).toBe(true);
    const message = (state as { message?: string }).message ?? "";
    expect(message).toContain("Email saved");
    expect(message).toContain("The old link no longer works.");
    expect(state).toMatchObject({ copy: { label: "Copy new link for " + NAME } });
  });

  it("offers no copy after an email that went out", async () => {
    svc.fixEmailAndResend.mockResolvedValueOnce({ ...base, kind: "emailed", byEmail: true, newLink: false, oldLinkDead: false, oldLinkWorks: true, changed: false });
    const state = await fixRecipientEmailAction(idle, fixForm());
    expect(state.ok).toBe(true);
    expect((state as { copy?: unknown }).copy).toBeUndefined();
  });

  it("returns the refusal as an error when the address is another signer's", async () => {
    svc.fixEmailAndResend.mockRejectedValueOnce(new ConflictError("Another signer already uses this email address."));
    const state = await fixRecipientEmailAction(idle, fixForm());
    expect(state.ok).toBe(false);
    expect(state).toMatchObject({ error: "Another signer already uses this email address." });
  });
});
