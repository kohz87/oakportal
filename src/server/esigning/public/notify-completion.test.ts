import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const sendMail = vi.fn();
const logError = vi.fn();
const record = vi.fn();
vi.mock("./record-completion-mail", () => ({ recordCompletionMail: (_ctx: unknown, input: unknown) => record(input) }));
vi.mock("@/lib/mail/send-mail", () => ({ sendMail: (...a: unknown[]) => sendMail(...a) }));
vi.mock("@/lib/log/logger", () => ({ logger: { error: (...a: unknown[]) => logError(...a) } }));
vi.mock("./plan-completion-copies", () => ({
  planCompletionCopies: () => [
    { name: "Mei Ling Tan", email: "bad@kopilane.example", recipientId: "r1", documentIds: [] },
    { name: "Harbourline Logistics", email: "ok@harbourline.example", recipientId: null, documentIds: [] },
  ],
}));

import { notifyCompletion } from "./notify-completion";

describe("notifyCompletion", () => {
  beforeEach(() => {
    sendMail.mockReset();
    logError.mockReset();
    record.mockReset();
  });
  it("keeps mailing the rest when one address fails, and logs it", async () => {
    sendMail.mockRejectedValueOnce(new Error("mailbox unavailable")).mockResolvedValueOnce({ id: "m1", mode: "smtp" });
    const bundle = { envelope: { title: "Lease", certificateId: "C1", attachCertificate: false }, recipients: [], documents: [], recipientDocuments: [] };
    const issued = { documents: [], certificate: { artifactId: "a", name: "cert.pdf" } };
    await expect(notifyCompletion({} as Ctx, bundle as never, issued, null, new Date())).resolves.toBeUndefined();
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(logError).toHaveBeenCalledTimes(1);
  });

  it("records what became of each mail, with the way it left", async () => {
    sendMail.mockRejectedValueOnce(new Error("mailbox unavailable")).mockResolvedValueOnce({ id: "m1", mode: "outbox" });
    const bundle = { envelope: { id: "e1", title: "Lease", certificateId: "C1", attachCertificate: false }, recipients: [], documents: [], recipientDocuments: [] };
    await notifyCompletion({} as Ctx, bundle as never, { documents: [], certificate: { artifactId: "a", name: "cert.pdf" } }, null, new Date());
    expect(record.mock.calls.map((call) => call[0])).toEqual([
      { envelopeId: "e1", recipientId: "r1", email: "bad@kopilane.example", mode: null, maybeSent: false },
      { envelopeId: "e1", recipientId: null, email: "ok@harbourline.example", mode: "outbox" },
    ]);
  });
});
