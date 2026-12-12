import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";

const sendMail = vi.fn();
const logError = vi.fn();
const built = vi.hoisted(() => [] as { sender: { senderName: string | null }; tooLarge?: boolean; linksUnavailable?: boolean }[]);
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
const loadSender = vi.fn();
vi.mock("../record-mail-outcome", () => ({ recordMailOutcome: (_ctx: unknown, input: unknown) => record(input) }));
vi.mock("@/lib/mail/send-mail", () => ({ sendMail: (...a: unknown[]) => sendMail(...a) }));
vi.mock("@/lib/mail/resolve-mail-transport", () => ({ resolveMailTransport: async () => ({ kind: "smtp" }) }));
vi.mock("../mail/load-envelope-sender", () => ({ loadEnvelopeSender: (...a: unknown[]) => loadSender(...a) }));
vi.mock("@/lib/log/logger", () => ({ logger: { error: (...a: unknown[]) => logError(...a) } }));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: vi.fn() }));
vi.mock("./plan-completion-copies", () => ({
  planCompletionCopies: () => [
    { name: "Mei Ling Tan", email: "bad@kopilane.example", recipientId: "r1", documentIds: [] },
    { name: "Harbourline Logistics", email: "ok@harbourline.example", recipientId: null, documentIds: [] },
  ],
}));

import { notifyCompletion } from "./notify-completion";

const bundle = { envelope: { id: "e1", title: "Lease", certificateId: "C1", createdById: "u1" }, recipients: [], documents: [], recipientDocuments: [] };
const issuedOf = (size: number) => ({ documents: [], certificate: { artifactId: "a", storedFileId: "f", size, name: "cert.pdf" } });
const HUGE = 30 * 1024 * 1024;
const run = (size = 10, base: string | null = null) => notifyCompletion({} as Ctx, bundle as never, issuedOf(size), base, new Date());

describe("notifyCompletion", () => {
  beforeEach(() => {
    built.length = 0;
    sendMail.mockReset().mockResolvedValue({ mode: "smtp" });
    logError.mockReset();
    record.mockReset();
    loadSender.mockReset().mockResolvedValue({ member: { id: "u1", name: "Priya Nair", email: "priya@kopi.example" }, firmName: "Your firm" });
    process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  });
  it("keeps mailing the rest when one address fails, and logs it", async () => {
    sendMail.mockRejectedValueOnce(new Error("mailbox unavailable"));
    await run();
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(logError).toHaveBeenCalledTimes(1);
  });
  it("tells the mail who sent the envelope", async () => {
    await run();
    expect(built.map((b) => b.sender.senderName)).toEqual(["Priya Nair", "Priya Nair"]);
  });

  it("attaches the files, by stored file id, without links", async () => {
    await run(10, "https://sign.kopi.example");
    const message = sendMail.mock.calls[0]![1] as { attachments: unknown; text: string };
    expect(message.attachments).toEqual([{ name: "cert.pdf", storedFileId: "f" }]);
    expect(message.text.includes("/verify/C1/download")).toBe(false);
  });

  it("links every file and attaches none when they are too large", async () => {
    await run(HUGE, "https://sign.kopi.example");
    const message = sendMail.mock.calls[0]![1] as { attachments: unknown[]; text: string };
    expect(message.attachments).toEqual([]);
    expect(message.text.includes("The files are too large to attach")).toBe(true);
    expect(message.text.includes("Download cert.pdf")).toBe(true);
  });

  it("says no links could be made only for files too large to attach with no public address", async () => {
    await run(HUGE);
    expect(built.at(-1)).toMatchObject({ tooLarge: true, linksUnavailable: true });
    expect(record.mock.calls.map((call) => call[0].noLinks)).toEqual([true, true]);
    record.mockReset();
    await run(10);
    expect(record.mock.calls.map((call) => call[0].noLinks)).toEqual([false, false]);
  });

  it("records what became of each mail once: sent, maybe, or not emailed because email is not set up", async () => {
    const first = { envelopeId: "e1", recipientId: "r1", mail: "completion", noLinks: false };
    const second = { envelopeId: "e1", recipientId: null, to: "ok@harbourline.example", mail: "completion", noLinks: false };
    sendMail.mockRejectedValueOnce(new Error("mailbox unavailable")).mockResolvedValueOnce({ id: "m1", mode: "outbox" });
    await run();
    sendMail.mockRejectedValueOnce(new AppError("The mail may have gone out", "MAIL_GRAPH_MAYBE_SENT", 502)).mockResolvedValueOnce({ mode: "graph" });
    await run();
    expect(record.mock.calls.map((call) => call[0])).toEqual([
      { ...first, result: "failed" },
      { ...second, result: "failed", mailOff: true },
      { ...first, result: "maybe" },
      { ...second, result: "sent", mailOff: false },
    ]);
  });

  it("records once that there was no sender to mail, when the sender is gone or has no address", async () => {
    for (const member of [null, { id: "u1", name: "Priya Nair", email: " " }]) {
      record.mockReset();
      loadSender.mockResolvedValue({ member, firmName: "Your firm" });
      await run();
      expect(record.mock.calls.map((call) => call[0]).filter((o) => o.noSender)).toEqual([
        { envelopeId: "e1", recipientId: null, mail: "completion", result: "failed", noSender: true },
      ]);
    }
  });

  it("still mails everyone when the sender cannot be looked up, and records that the sender's copy was not sent", async () => {
    loadSender.mockRejectedValue(new Error("database away"));
    await run();
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(record.mock.calls.map((call) => call[0]).filter((o) => o.noSender || o.senderUnknown)).toEqual([
      { envelopeId: "e1", recipientId: null, mail: "completion", result: "failed", senderUnknown: true },
    ]);
  });
});
