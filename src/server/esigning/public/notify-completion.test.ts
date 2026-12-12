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
vi.mock("../record-mail-outcome", () => ({ recordMailOutcome: (_ctx: unknown, input: unknown) => record(input) }));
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
    await notifyCompletion({} as Ctx, bundle as never, issued, null, new Date());
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(logError).toHaveBeenCalledTimes(1);
  });
  it("tells the mail who sent the envelope, and that no download links could be made", async () => {
    built.length = 0;
    sendMail.mockResolvedValue({ mode: "smtp" });
    const bundle = { envelope: { title: "Lease", certificateId: "C1", attachCertificate: false, createdById: "u1" }, recipients: [], documents: [], recipientDocuments: [] };
    const issued = { documents: [], certificate: { artifactId: "a", name: "cert.pdf" } };
    await notifyCompletion({} as Ctx, bundle as never, issued, null, new Date());
    expect(built.map((b) => [b.sender.senderName, b.linksUnavailable])).toEqual([["Priya Nair", true], ["Priya Nair", true]]);
  });

  it("records what became of each mail once: sent, maybe, or not emailed because email is not set up", async () => {
    const bundle = { envelope: { id: "e1", title: "Lease", certificateId: "C1", attachCertificate: false, createdById: "u1" }, recipients: [], documents: [], recipientDocuments: [] };
    const issued = { documents: [], certificate: { artifactId: "a", name: "cert.pdf" } };
    const first = { envelopeId: "e1", recipientId: "r1", mail: "completion" };
    const second = { envelopeId: "e1", recipientId: null, to: "ok@harbourline.example", mail: "completion" };
    sendMail.mockRejectedValueOnce(new Error("mailbox unavailable")).mockResolvedValueOnce({ id: "m1", mode: "outbox" });
    await notifyCompletion({} as Ctx, bundle as never, issued, null, new Date());
    sendMail.mockRejectedValueOnce(new AppError("The mail may have gone out", "MAIL_GRAPH_MAYBE_SENT", 502)).mockResolvedValueOnce({ mode: "graph" });
    await notifyCompletion({} as Ctx, bundle as never, issued, "https://sign.kopi.example", new Date());
    expect(record.mock.calls.map((call) => call[0])).toEqual([
      { ...first, noLinks: true, result: "failed" },
      { ...second, noLinks: true, result: "failed", mailOff: true },
      { ...first, noLinks: false, result: "maybe" },
      { ...second, noLinks: false, result: "sent", mailOff: false },
    ]);
  });
});
