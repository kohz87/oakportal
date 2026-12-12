import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { buildOutboundPlan } from "../build-outbound-plan";
import { certificateFileName } from "../certificate-file-name";
import { signedCopyName } from "../signed-copy-name";
import { notifyCompletion } from "./notify-completion";

const sent = vi.hoisted(() => [] as { to: string[]; subject: string; text: string }[]);
const sender = { senderName: "Priya Nair", firmName: "Kopi & Co" };
vi.mock("@/lib/mail/send-mail", () => ({ sendMail: async (_ctx: unknown, msg: (typeof sent)[number]) => (sent.push(msg), { mode: "smtp" }) }));
vi.mock("../record-mail-outcome", () => ({ recordMailOutcome: async () => {} }));
vi.mock("../mail/load-mail-sender", () => ({ loadMailSender: async () => ({ senderName: "Priya Nair", firmName: "Kopi & Co" }) }));

const envelope = {
  title: "Share transfer 2026",
  certificateId: "CERT1",
  attachCertificate: true,
  notifySignersOnCompletion: true,
  copyCcOnCompletion: true,
  completionCopyEmails: ["files@kopi.example"],
};
const person = (id: string, type: string) => ({
  id, type, name: id, email: id + "@kopi.example", removedAt: null, requiresAccessCode: false, signingOrder: null, signingGroup: null,
});
const recipients = [person("mei", "SIGNER"), person("ng", "CC")];
const documents = [{ id: "d1", fileName: "Share transfer.pdf", visibility: "EVERYONE" }];
const assignments = [{ recipientId: "mei", documentId: "d1" }];

// The links differ (a preview has none to show) and so does the deadline (no completion date yet); nothing else may.
const comparable = (text: string) =>
  text.replace(/https?:\/\/\S+|\[download link\]|\[certificate check page\]/g, "LINK").replace(/The download links work [^\n]+\./g, "DEADLINE");

describe("the completion preview on the review step", () => {
  it.each([
    ["with a public address", "https://sign.kopi.example"],
    ["without a public address", null],
  ])("is the mail that is sent, apart from the links and the date: %s", async (_name, base) => {
    sent.length = 0;
    // A made-up key: the download links in the real mail are signed with it.
    process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
    const bundle = { envelope, recipients, documents, recipientDocuments: assignments };
    const issued = {
      documents: [{ documentId: "d1", artifactId: "a1", name: signedCopyName("Share transfer.pdf") }],
      certificate: { artifactId: "a2", name: certificateFileName("CERT1") },
    };
    await notifyCompletion({} as Ctx, bundle as never, issued, base, new Date());
    const people = buildOutboundPlan({
      envelope: { ...envelope, emailSubject: null, message: null, deliveryMethod: "EMAIL", signingOrder: "PARALLEL", expiresAt: null },
      recipients,
      documents,
      assignments,
      sender,
      linksUnavailable: base === null,
      now: new Date(),
    });
    const previews = people.map((p) => ({ to: p.address, mail: p.previews.find((preview) => preview.label === "Completion")! }));
    expect(previews.map((p) => p.to).sort()).toEqual(sent.map((m) => m.to[0]).sort());
    for (const { to, mail } of previews) {
      const real = sent.find((m) => m.to[0] === to)!;
      expect(mail.subject).toBe(real.subject);
      expect(comparable(mail.text) === comparable(real.text)).toBe(true);
      expect(mail.text.includes("The download links could not be made")).toBe(base === null);
    }
    const promised = people.flatMap((p) => p.receives).filter((line) => /download link/i.test(line));
    expect(promised.every((line) => line.includes("without download links") === (base === null))).toBe(true);
  });
});
