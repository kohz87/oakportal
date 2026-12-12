import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  create: vi.fn(),
  log: vi.fn(),
}));

vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({ $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn({ esigningEnvelopeEvent: { create: h.create } }) }),
}));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: h.log }));

import { recordCompletionMail } from "./record-completion-mail";

const ctx = { workspaceId: "w1", userId: null, roleId: null, actor: "system", channel: "system" } as never;

// The event row written for the last call: its action and metadata.
const written = () => {
  const data = (h.create.mock.calls.at(-1)![0] as { data: { action: string; metadata: unknown; recipientId: string | null } }).data;
  return { action: data.action, metadata: data.metadata, recipientId: data.recipientId };
};

beforeEach(() => {
  h.create.mockReset().mockResolvedValue({});
  h.log.mockReset();
});

describe("recordCompletionMail", () => {
  it("records a mail that went out as sent, for a signer", async () => {
    await recordCompletionMail(ctx, { envelopeId: "e1", recipientId: "r1", email: "ann@example.test", mode: "smtp" });
    expect(written()).toEqual({ action: "EMAIL_SENT", metadata: { mail: "completion" }, recipientId: "r1" });
  });

  it("records a mail that did not go out as failed, and names an extra address by its address", async () => {
    await recordCompletionMail(ctx, { envelopeId: "e1", recipientId: null, email: "copy@example.test", mode: null });
    expect(written()).toEqual({ action: "EMAIL_FAILED", metadata: { mail: "completion", to: "copy@example.test" }, recipientId: null });
  });

  it("marks a mail kept in the local outbox", async () => {
    await recordCompletionMail(ctx, { envelopeId: "e1", recipientId: "r1", email: "ann@example.test", mode: "outbox" });
    expect(written().metadata).toEqual({ mail: "completion", outbox: true });
  });

  it("records a mail that may have gone out as sent, with the doubt", async () => {
    await recordCompletionMail(ctx, { envelopeId: "e1", recipientId: "r1", email: "ann@example.test", mode: null, maybeSent: true });
    expect(written()).toEqual({ action: "EMAIL_SENT", metadata: { mail: "completion", maybeSent: true }, recipientId: "r1" });
  });

  it("never throws when the record cannot be written, and logs it", async () => {
    h.create.mockRejectedValueOnce(new Error("database is down"));
    await expect(recordCompletionMail(ctx, { envelopeId: "e1", recipientId: "r1", email: "ann@example.test", mode: "smtp" })).resolves.toBeUndefined();
    expect(h.log).toHaveBeenCalledWith("Could not record the outcome of a completion email", expect.any(Error));
  });
});
