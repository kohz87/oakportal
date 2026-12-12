import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const sendMail = vi.fn();
vi.mock("@/lib/mail/send-mail", () => ({ sendMail: (...a: unknown[]) => sendMail(...a) }));
vi.mock("../mail/load-mail-sender", () => ({ loadMailSender: async () => ({ senderName: null, firmName: "Your firm" }) }));
vi.mock("@/lib/log/logger", () => ({ logger: { error: vi.fn() } }));
vi.mock("@/lib/workspace/list-workspace-members", () => ({ listWorkspaceMembers: async () => [] }));
vi.mock("./record-completion-mail", () => ({ recordCompletionMail: vi.fn() }));
vi.mock("./plan-completion-copies", () => ({
  planCompletionCopies: () => [
    { name: "Mei Ling Tan", email: "mei@kopilane.example", documentIds: ["d1"], isSigner: true },
    { name: null, email: "accounts@kopilane.example", documentIds: ["d1"], isSigner: false },
  ],
}));

import { notifyCompletion } from "./notify-completion";

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});
beforeEach(() => sendMail.mockReset().mockResolvedValue({ mode: "smtp" }));

describe("notifyCompletion and the certificate", () => {
  it("gives the full certificate to signers only, never to CC or extra copy addresses", async () => {
    const bundle = { envelope: { title: "Lease", certificateId: "C1", attachCertificate: true }, recipients: [], documents: [], recipientDocuments: [] };
    const issued = {
      documents: [{ documentId: "d1", artifactId: "a1", name: "Lease (signed).pdf" }],
      certificate: { artifactId: "a2", name: "Certificate C1.pdf" },
    };
    await notifyCompletion({} as Ctx, bundle as never, issued, "https://sign.kopilane.example", new Date());
    const text = (to: string) => String(sendMail.mock.calls.find((c) => (c[1] as { to: string[] }).to[0] === to)?.[1].text);
    expect(text("mei@kopilane.example")).toContain("Certificate C1.pdf");
    expect(text("accounts@kopilane.example")).not.toContain("Certificate C1.pdf");
    expect(text("accounts@kopilane.example")).toContain("Lease (signed).pdf");
  });
});
