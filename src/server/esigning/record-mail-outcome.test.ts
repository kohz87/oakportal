import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  create: vi.fn(),
  log: vi.fn(),
}));

vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({ $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn({ esigningEnvelopeEvent: { create: h.create } }) }),
}));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: h.log }));

import { recordMailOutcome } from "./record-mail-outcome";

const ctx = { workspaceId: "w1", userId: null, roleId: null, actor: "system", channel: "system" } as never;

// The event row written for the last call: its action and metadata.
const written = () => {
  const data = (h.create.mock.calls.at(-1)![0] as { data: { action: string; metadata: unknown; recipientId: string | null } }).data;
  return { action: data.action, metadata: data.metadata, recipientId: data.recipientId };
};
const completion = { envelopeId: "e1", recipientId: "r1", mail: "completion" as const };

beforeEach(() => {
  h.create.mockReset().mockResolvedValue({});
  h.log.mockReset();
});

describe("recordMailOutcome", () => {
  it("records a mail that went out as sent", async () => {
    await recordMailOutcome(ctx, { ...completion, result: "sent", mailOff: false, noLinks: false });
    expect(written()).toEqual({ action: "EMAIL_SENT", metadata: { mail: "completion" }, recipientId: "r1" });
  });

  it("records a mail that did not go out as failed, and names an extra address by its address", async () => {
    await recordMailOutcome(ctx, { ...completion, recipientId: null, to: "copy@example.test", result: "failed" });
    expect(written()).toEqual({ action: "EMAIL_FAILED", metadata: { mail: "completion", to: "copy@example.test" }, recipientId: null });
  });

  it("records a mail kept in the local outbox as not sent, with email off, and says when it had no links", async () => {
    await recordMailOutcome(ctx, { ...completion, result: "failed", mailOff: true, noLinks: true });
    expect(written()).toEqual({ action: "EMAIL_FAILED", metadata: { mail: "completion", mailOff: true, noLinks: true }, recipientId: "r1" });
  });

  it("records a mail that may have gone out as sent, with the doubt", async () => {
    await recordMailOutcome(ctx, { ...completion, result: "maybe" });
    expect(written()).toEqual({ action: "EMAIL_SENT", metadata: { mail: "completion", maybeSent: true }, recipientId: "r1" });
  });

  it("never throws when the record cannot be written, and logs it", async () => {
    h.create.mockRejectedValueOnce(new Error("database is down"));
    await expect(recordMailOutcome(ctx, { ...completion, result: "sent" })).resolves.toBeUndefined();
    expect(h.log).toHaveBeenCalledWith("Could not record the outcome of a signing email", expect.any(Error));
  });
});
