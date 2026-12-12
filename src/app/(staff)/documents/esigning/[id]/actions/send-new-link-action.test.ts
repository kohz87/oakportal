import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError } from "@/lib/errors";
import { sendNewLinkAction } from "./send-new-link-action";

const svc = vi.hoisted(() => ({ deliverSignerLink: vi.fn() }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/esigning/deliver-signer-link", () => ({ deliverSignerLink: svc.deliverSignerLink }));
vi.mock("../_lib/revalidate-envelope", () => ({ revalidateEnvelope: vi.fn() }));

const form = new FormData();
form.set("envelopeId", "e1");
form.set("recipientId", "r1");

describe("sendNewLinkAction", () => {
  beforeEach(() => svc.deliverSignerLink.mockReset());

  it("delivers that signer's link and reports it without claiming an email address was saved", async () => {
    svc.deliverSignerLink.mockResolvedValueOnce({
      kind: "emailed", recipientId: "r1", name: "Mei Ling Tan", email: "mei.ling@kopi.example", byEmail: true,
      newLink: true, oldLinkDead: false, oldLinkWorks: false,
    });
    const state = await sendNewLinkAction({ ok: true }, form);
    expect(svc.deliverSignerLink).toHaveBeenCalledWith({}, { envelopeId: "e1", recipientId: "r1" });
    expect(state).toEqual({ ok: true, message: "A link was emailed to Mei Ling Tan at mei.ling@kopi.example.", warning: false });
  });

  it("returns a refusal as an error", async () => {
    svc.deliverSignerLink.mockRejectedValueOnce(new ConflictError("This signer has already responded."));
    expect(await sendNewLinkAction({ ok: true }, form)).toMatchObject({ ok: false, error: "This signer has already responded." });
  });
});
