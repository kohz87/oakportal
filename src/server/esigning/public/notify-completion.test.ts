import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";

const sendMail = vi.fn();
const logError = vi.fn();
const built = vi.hoisted(() => [] as { sender: { senderName: string | null }; linksUnavailable?: boolean }[]);
vi.mock("../mail/build-completion-mail", async (importOriginal) => {
  const real = await importOriginal<typeof import("../mail/build-completion-mail")>();
  return {
    buildCompletionMail: (input: Parameters<typeof real.buildCompletionMail>[0]) => {
      built.push(input);
      return real.buildCompletionMail(input);
    },
  };
});
const record = vi.fn();
vi.mock("./record-completion-mail", () => ({ recordCompletionMail: (_ctx: unknown, input: unknown) => record(input) }));
vi.mock("@/lib/mail/send-mail", () => ({ sendMail: (...a: unknown[]) => sendMail(...a) }));
vi.mock("../mail/load-mail-sender", () => ({ loadMailSender: async () => ({ senderName: "Priya Nair", firmName: "Your firm" }) }));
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
    sendMail.mockRejectedValueOnce(new Error("mailbox unavailable")).mockResolvedValueOnce({ mode: "smtp" });
    const bundle = { envelope: { title: "Lease", certificateId: "C1", attachCertificate: false, createdById: "u1" }, recipients: [], documents: [], recipientDocuments: [] };
    const issued = { documents: [], certificate: { artifactId: "a", name: "cert.pdf" } };
    await expect(notifyCompletion({} as Ctx, bundle as never, issued, null, new Date())).resolves.toEqual({ planned: 2, sent: 1, maybe: 0 });
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(logError).toHaveBeenCalledTimes(1);
  });
  it("does not count a mail that only reached the local outbox as sent", async () => {
    sendMail.mockResolvedValue({ mode: "outbox" });
    const bundle = { envelope: { title: "Lease", certificateId: "C1", attachCertificate: false, createdById: "u1" }, recipients: [], documents: [], recipientDocuments: [] };
    const issued = { documents: [], certificate: { artifactId: "a", name: "cert.pdf" } };
    await expect(notifyCompletion({} as Ctx, bundle as never, issued, null, new Date())).resolves.toEqual({ planned: 2, sent: 0, maybe: 0 });
  });
  it("counts a mail that only may have gone apart from one that left", async () => {
    sendMail.mockRejectedValueOnce(new AppError("The mail may have gone out", "MAIL_GRAPH_MAYBE_SENT", 502)).mockResolvedValueOnce({ mode: "graph" });
    const bundle = { envelope: { title: "Lease", certificateId: "C1", attachCertificate: false, createdById: "u1" }, recipients: [], documents: [], recipientDocuments: [] };
    const issued = { documents: [], certificate: { artifactId: "a", name: "cert.pdf" } };
    await expect(notifyCompletion({} as Ctx, bundle as never, issued, null, new Date())).resolves.toEqual({ planned: 2, sent: 1, maybe: 1 });
  });
  it("tells the mail who sent the envelope, and that no download links could be made", async () => {
    built.length = 0;
    sendMail.mockResolvedValue({ mode: "smtp" });
    const bundle = { envelope: { title: "Lease", certificateId: "C1", attachCertificate: false, createdById: "u1" }, recipients: [], documents: [], recipientDocuments: [] };
    const issued = { documents: [], certificate: { artifactId: "a", name: "cert.pdf" } };
    await notifyCompletion({} as Ctx, bundle as never, issued, null, new Date());
    expect(built.map((b) => [b.sender.senderName, b.linksUnavailable])).toEqual([["Priya Nair", true], ["Priya Nair", true]]);
  });

  it("records what became of each mail, with the way it left", async () => {
    sendMail.mockRejectedValueOnce(new Error("mailbox unavailable")).mockResolvedValueOnce({ id: "m1", mode: "outbox" });
    const bundle = { envelope: { id: "e1", title: "Lease", certificateId: "C1", attachCertificate: false, createdById: "u1" }, recipients: [], documents: [], recipientDocuments: [] };
    await notifyCompletion({} as Ctx, bundle as never, { documents: [], certificate: { artifactId: "a", name: "cert.pdf" } }, null, new Date());
    expect(record.mock.calls.map((call) => call[0])).toEqual([
      { envelopeId: "e1", recipientId: "r1", email: "bad@kopilane.example", mode: null, maybeSent: false },
      { envelopeId: "e1", recipientId: null, email: "ok@harbourline.example", mode: "outbox" },
    ]);
  });
});
