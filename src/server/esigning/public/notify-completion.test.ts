import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const sendMail = vi.fn();
const logError = vi.fn();
vi.mock("@/lib/mail/send-mail", () => ({ sendMail: (...a: unknown[]) => sendMail(...a) }));
vi.mock("../mail/load-mail-sender", () => ({ loadMailSender: async () => ({ senderName: null, firmName: "Your firm" }) }));
vi.mock("@/lib/log/logger", () => ({ logger: { error: (...a: unknown[]) => logError(...a) } }));
vi.mock("./plan-completion-copies", () => ({
  planCompletionCopies: () => [
    { name: "Mei Ling Tan", email: "bad@kopilane.example", documentIds: [] },
    { name: "Harbourline Logistics", email: "ok@harbourline.example", documentIds: [] },
  ],
}));

import { notifyCompletion } from "./notify-completion";

describe("notifyCompletion", () => {
  beforeEach(() => {
    sendMail.mockReset();
    logError.mockReset();
  });
  it("keeps mailing the rest when one address fails, and logs it", async () => {
    sendMail.mockRejectedValueOnce(new Error("mailbox unavailable")).mockResolvedValueOnce(undefined);
    const bundle = { envelope: { title: "Lease", certificateId: "C1", attachCertificate: false }, recipients: [], documents: [], recipientDocuments: [] };
    const issued = { documents: [], certificate: { artifactId: "a", name: "cert.pdf" } };
    await expect(notifyCompletion({} as Ctx, bundle as never, issued, null, new Date())).resolves.toBeUndefined();
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(logError).toHaveBeenCalledTimes(1);
  });
});
