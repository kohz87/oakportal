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
const senderPerson = { name: "Priya Nair", email: "priya@kopi.example" };
const way = vi.hoisted(() => ({ kind: "smtp" as "smtp" | "graph" }));
vi.mock("@/lib/mail/resolve-mail-transport", () => ({ resolveMailTransport: async () => ({ kind: way.kind }) }));
vi.mock("../mail/load-envelope-sender", () => ({
  loadEnvelopeSender: async () => ({ member: { id: "u1", name: "Priya Nair", email: "priya@kopi.example" }, firmName: "Kopi & Co" }),
}));

const envelope = {
  title: "Share transfer 2026",
  certificateId: "CERT1",
  notifySignersOnCompletion: true,
  copyCcOnCompletion: true,
  completionCopyEmails: ["files@kopi.example"],
};
const person = (id: string, type: string) => ({
  id, type, name: id, email: id + "@kopi.example", removedAt: null, requiresAccessCode: false, signingOrder: null, signingGroup: null,
});
const recipients = [person("mei", "SIGNER"), person("ng", "CC")];
const documents = [{ id: "d1", fileName: "Share transfer.pdf", visibility: "EVERYONE", fileSize: 10 }];
const assignments = [{ recipientId: "mei", documentId: "d1" }];

const file = (id: string, size = 10) => ({ artifactId: "a-" + id, storedFileId: "f-" + id, size });

describe("the completion lines on the review step", () => {
  it.each([
    ["with a public address", "https://sign.kopi.example", documents, "smtp"],
    ["without a public address", null, documents, "smtp"],
    ["with a signers-only document and a sender who is not a recipient", "https://sign.kopi.example", [...documents, { id: "d2", fileName: "Side letter.pdf", visibility: "SIGNERS_ONLY", fileSize: 10 }], "smtp"],
    ["with a 5 MB scan, too large for Microsoft 365", "https://sign.kopi.example", [{ ...documents[0]!, fileSize: 5_000_000 }], "graph"],
    ["with a 5 MB scan and no public address", null, [{ ...documents[0]!, fileSize: 5_000_000 }], "graph"],
  ] as const)("name who is mailed and whether the files fit, as the sending code does: %s", async (_name, base, docs, kind) => {
    sent.length = 0;
    way.kind = kind;
    // A made-up key: the download links in the real mail are signed with it.
    process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
    const bundle = { envelope, recipients, documents: docs, recipientDocuments: assignments };
    const issued = {
      documents: docs.map((doc) => ({ documentId: doc.id, name: signedCopyName(doc.fileName), signed: file("s" + doc.id, doc.fileSize), combined: file("c" + doc.id, doc.fileSize) })),
      certificate: { ...file("cert"), name: certificateFileName("CERT1") },
    };
    await notifyCompletion({} as Ctx, bundle as never, issued, base, new Date());
    const people = buildOutboundPlan({
      envelope: { ...envelope, deliveryMethod: "EMAIL", signingOrder: "PARALLEL" },
      recipients,
      documents: [...docs],
      assignments,
      sender,
      senderPerson,
      linksUnavailable: base === null,
      transport: kind,
    });
    const mailed = people.filter((p) => p.receives.every((line) => line.text !== "Nothing on completion"));
    expect(mailed.map((p) => p.address).sort()).toEqual(sent.map((m) => m.to[0]).sort());
    expect(mailed.map((p) => p.address)).toContain(senderPerson.email);
    for (const person of mailed) {
      const real = sent.find((m) => m.to[0] === person.address)!;
      const linked = person.receives.some((line) => line.text.startsWith("Too large to attach"));
      expect(linked).toBe(real.text.includes("too large to attach"));
      expect(linked).toBe(kind === "graph");
    }
  });
});
