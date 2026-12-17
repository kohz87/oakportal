import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const sendMail = vi.fn();
vi.mock("@/lib/mail/send-mail", () => ({ sendMail: (...a: unknown[]) => sendMail(...a) }));
vi.mock("@/lib/mail/resolve-mail-transport", () => ({ resolveMailTransport: async () => ({ kind: "smtp" }) }));
vi.mock("../mail/load-envelope-sender", () => ({
  loadEnvelopeSender: async () => ({ member: { id: "u1", name: "Priya Nair", email: "priya@kopi.example" }, firmName: "Your firm" }),
}));
vi.mock("../record-mail-outcome", () => ({ recordMailOutcome: vi.fn() }));

import { notifyCompletion } from "./notify-completion";

beforeEach(() => sendMail.mockReset().mockResolvedValue({ mode: "smtp" }));

const file = (id: string) => ({ artifactId: "a-" + id, storedFileId: "f-" + id, size: 10 });
const bundle = {
  envelope: { id: "e1", title: "Lease", certificateId: "C1", createdById: "u1", notifySignersOnCompletion: true, copyCcOnCompletion: true, completionCopyEmails: ["files@kopi.example"] },
  recipients: [
    { id: "mei", name: "Mei", email: "mei@kopi.example", type: "SIGNER", removedAt: null },
    { id: "ng", name: "Ng", email: "ng@kopi.example", type: "CC", removedAt: null },
  ],
  documents: [
    { id: "d1", visibility: "EVERYONE" },
    { id: "d2", visibility: "SIGNERS_ONLY" },
  ],
  recipientDocuments: [{ recipientId: "mei", documentId: "d2" }],
};
const issued = {
  documents: [
    { documentId: "d1", name: "Lease (signed).pdf", signed: file("s1"), combined: file("c1") },
    { documentId: "d2", name: "Side letter (signed).pdf", signed: file("s2"), combined: file("c2") },
  ],
  certificate: { ...file("cert"), name: "Certificate C1.pdf" },
};
const attachedTo = (to: string) =>
  (sendMail.mock.calls.find((c) => (c[1] as { to: string[] }).to[0] === to)?.[1] as { attachments: { storedFileId: string }[] }).attachments.map(
    (a) => a.storedFileId,
  );

describe("notifyCompletion and the certificate", () => {
  it("gives signers, CC, extra addresses and the sender the documents with the certificate, and no one a document they may not see", async () => {
    await notifyCompletion({} as Ctx, bundle as never, issued, "https://sign.kopilane.example", new Date());
    expect(sendMail).toHaveBeenCalledTimes(4);
    expect(attachedTo("mei@kopi.example")).toEqual(["f-c1", "f-c2"]);
    expect(attachedTo("priya@kopi.example")).toEqual(["f-c1", "f-c2"]);
    expect(attachedTo("ng@kopi.example")).toEqual(["f-c1"]);
    expect(attachedTo("files@kopi.example")).toEqual(["f-c1"]);
  });

  it("sends the plain signed copy and the certificate for a document whose combined file could not be made", async () => {
    const partly = { ...issued, documents: [{ ...issued.documents[0]!, combined: null }, issued.documents[1]!] };
    await notifyCompletion({} as Ctx, bundle as never, partly, null, new Date());
    expect(attachedTo("priya@kopi.example")).toEqual(["f-s1", "f-c2", "f-cert"]);
    expect(attachedTo("ng@kopi.example")).toEqual(["f-s1", "f-cert"]);
  });

  const bodyTo = (to: string) => (sendMail.mock.calls.find((c) => (c[1] as { to: string[] }).to[0] === to)?.[1] as { text: string; html: string });

  it("greets a CC person with no name by no name, not by part of their address", async () => {
    const unnamed = { ...bundle, recipients: [bundle.recipients[0]!, { id: "ng", name: "jane_doe", email: "jane_doe@example.test", type: "CC", removedAt: null }] };
    await notifyCompletion({} as Ctx, unnamed as never, issued, null, new Date());
    expect(bodyTo("jane_doe@example.test").text.startsWith("Lease is complete")).toBe(true);
    expect(bodyTo("jane_doe@example.test").html).not.toContain("Hello");
    expect(bodyTo("mei@kopi.example").text.startsWith("Hello Mei, ")).toBe(true);
  });

  it("points the check button at the address it is given, and has none without one", async () => {
    await notifyCompletion({} as Ctx, bundle as never, issued, "https://sign.example.test/", new Date());
    expect(bodyTo("mei@kopi.example").html).toContain('href="https://sign.example.test/verify/C1"');
    sendMail.mockClear();
    await notifyCompletion({} as Ctx, bundle as never, issued, null, new Date());
    expect(bodyTo("mei@kopi.example").text).not.toContain("/verify/");
  });

});
