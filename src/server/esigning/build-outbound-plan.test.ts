import { describe, expect, it } from "vitest";
import { MAIL_ATTACHMENT_TOTAL_BYTES } from "@/lib/mail/mail-attachments-fit";
import { buildOutboundPlan, CERTIFICATE_PAGES_ALLOWANCE_BYTES, type OutboundPlanInput } from "./build-outbound-plan";
import { buildCertificatePdf } from "./public/build-certificate-pdf";

const sender = { senderName: "Priya Nair", firmName: "Kopi & Co" };
const now = new Date("2026-12-12T02:00:00Z");

const recipient = (id: string, name: string, extra: Partial<OutboundPlanInput["recipients"][number]> = {}) => ({
  id,
  name,
  email: id + "@kopi.example",
  type: "SIGNER",
  removedAt: null,
  requiresAccessCode: false,
  signingOrder: null,
  signingGroup: null,
  ...extra,
});

function makeInput(
  envelope: Partial<OutboundPlanInput["envelope"]> = {},
  recipients: OutboundPlanInput["recipients"] = [
    recipient("r1", "Mei Ling", { signingOrder: 1 }),
    recipient("r2", "Ahmad", { signingOrder: 2 }),
  ],
): OutboundPlanInput {
  return {
    envelope: {
      title: "Share transfer 2026",
      emailSubject: null,
      message: null,
      deliveryMethod: "EMAIL",
      signingOrder: "SEQUENTIAL",
      certificateId: "CERT123",
      notifySignersOnCompletion: true,
      copyCcOnCompletion: true,
      completionCopyEmails: [],
      expiresAt: null,
      ...envelope,
    },
    recipients,
    documents: [
      { id: "d1", fileName: "Share transfer.pdf", visibility: "EVERYONE", fileSize: 10 },
      { id: "d2", fileName: "Signers only.pdf", visibility: "SIGNERS_ONLY", fileSize: 10 },
    ],
    assignments: [
      { recipientId: "r1", documentId: "d1" },
      { recipientId: "r1", documentId: "d2" },
      { recipientId: "r2", documentId: "d1" },
    ],
    sender,
    senderPerson: null,
    linksUnavailable: false,
    transport: "smtp",
    now,
  };
}

// The lines of a row as text, the documents of a line after a colon.
const lines = (person: ReturnType<typeof buildOutboundPlan>[number]) =>
  person.receives.map((line) => (line.documents ? line.text + ": " + line.documents.join(", ") : line.text));

const byKey = (people: ReturnType<typeof buildOutboundPlan>, key: string) => {
  const person = people.find((item) => item.key === key);
  if (!person) throw new Error("no person " + key);
  return person;
};

describe("buildOutboundPlan", () => {
  it("sends the first signer now and the next one when their turn comes, with the your-turn subject", () => {
    const people = buildOutboundPlan(makeInput());
    expect(lines(byKey(people, "r1"))).toContain("Invitation email now");
    expect(lines(byKey(people, "r2"))).toContain("Invitation email when it is their turn");
    expect(byKey(people, "r2").previews[0]).toEqual(expect.objectContaining({ label: "Your turn", subject: "Your turn to sign: Share transfer 2026" }));
  });

  it("says manual link, with no invitation preview, on link delivery", () => {
    const people = buildOutboundPlan(
      makeInput({ deliveryMethod: "SHARE_LINK" }, [recipient("r1", "Mei Ling", { email: null, signingOrder: 1 })]),
    );
    expect(people[0]!.address).toBe("Manual link");
    expect(lines(people[0]!)).toContain("Manual link, now");
    expect(people[0]!.previews.some((preview) => preview.label === "Invitation")).toBe(false);
  });

  it("says a signer with no address needs one for email delivery, and promises no invitation", () => {
    const people = buildOutboundPlan(makeInput({}, [recipient("r1", "Mei Ling", { email: " ", signingOrder: 1 })]));
    expect(people[0]!.address).toBe("No email address: add one before sending");
    expect(lines(people[0]!).some((line) => line.startsWith("Invitation email") || line.startsWith("Manual link"))).toBe(false);
    expect(people[0]!.previews.some((preview) => preview.label === "Invitation")).toBe(false);
  });

  it("promises a one-time code only to a signer with an address to send it to", () => {
    const code = (email: string) => lines(buildOutboundPlan(makeInput({}, [recipient("r1", "Mei Ling", { email, signingOrder: 1, requiresAccessCode: true })]))[0]!);
    expect(code("mei@kopi.example").some((line) => line.startsWith("One-time code"))).toBe(true);
    expect(code("").some((line) => line.startsWith("One-time code"))).toBe(false);
  });

  it("tells everyone, CC included, that the certificate is attached, worded for one document or several", () => {
    const cc = recipient("c1", "Ng CC", { type: "CC", email: "cc@kopi.example" });
    const people = buildOutboundPlan(makeInput({}, [recipient("r1", "Mei Ling", { signingOrder: 1 }), cc]));
    expect(lines(byKey(people, "r1"))).toContain("Certificate of completion as the last pages of each, attached");
    expect(lines(byKey(people, "c1"))).toContain("Certificate of completion as the last pages, attached");
    expect(people.flatMap(lines).some((line) => /too large/i.test(line))).toBe(false);
    const completion = byKey(people, "c1").previews.find((preview) => preview.label === "Completion");
    expect(completion?.text).toContain("Attached, with the certificate of completion as its last pages:\n- Share transfer (signed).pdf");
  });

  it("says who will get links instead, when their originals are already too large to attach", () => {
    const input = makeInput({}, [recipient("r1", "Mei Ling", { signingOrder: 1 }), recipient("c1", "Ng CC", { type: "CC", email: "cc@kopi.example" })]);
    const documents = input.documents.map((doc) => (doc.id === "d2" ? { ...doc, fileSize: 30 * 1024 * 1024 } : doc));
    const people = buildOutboundPlan({ ...input, documents });
    expect(lines(byKey(people, "r1"))).toContain("Too large to attach: sent as download links");
    expect(lines(byKey(people, "r1"))).toContain("Certificate of completion as the last pages of each");
    expect(lines(byKey(people, "c1"))).toContain("Certificate of completion as the last pages, attached");
    const unlinked = buildOutboundPlan({ ...input, documents, linksUnavailable: true });
    expect(lines(byKey(unlinked, "r1"))).toContain("Too large to attach, and no links can be made: no public address is set up");
  });

  it("gives a sender who is not on the envelope a row of their own with every document", () => {
    const people = buildOutboundPlan({ ...makeInput(), senderPerson: { name: "Priya Nair", email: "priya@kopi.example" } });
    const row = byKey(people, "sender");
    expect([row.name, row.address]).toEqual(["Priya Nair", "priya@kopi.example"]);
    expect(lines(row)).toContain("On completion: Share transfer.pdf, Signers only.pdf");
    expect(lines(row)).toContain("As the sender: every document");
    expect(row.previews.map((preview) => preview.label)).toEqual(["Completion"]);
  });

  it("merges a sender who also signs into their own row", () => {
    const people = buildOutboundPlan({ ...makeInput(), senderPerson: { name: "Priya Nair", email: "R2@kopi.example" } });
    expect(people.map((person) => person.key)).toEqual(["r1", "r2"]);
    expect(people).toHaveLength(2);
    expect(lines(byKey(people, "r2"))).toContain("As the sender: every document");
    expect(lines(byKey(people, "r2"))).toContain("On completion: Share transfer.pdf, Signers only.pdf");
  });

  it("says nothing on completion when signers are not told", () => {
    const people = buildOutboundPlan(makeInput({ notifySignersOnCompletion: false }));
    expect(lines(byKey(people, "r1"))).toContain("Nothing on completion");
  });

  it("lists the documents in the envelope's order, whatever order the signer was assigned them", () => {
    const input = makeInput({}, [recipient("r1", "Mei Ling", { signingOrder: 1 })]);
    input.assignments = [{ recipientId: "r1", documentId: "d2" }, { recipientId: "r1", documentId: "d1" }];
    expect(lines(buildOutboundPlan(input)[0]!)).toContain("Signs: Share transfer.pdf, Signers only.pdf");
  });

  it("lists a signer and a CC who share an address once, with one email and one preview", () => {
    // Ng CC is a CC person at the same address as the signer (r1@kopi.example).
    const people = buildOutboundPlan(
      makeInput({}, [recipient("c1", "Ng CC", { type: "CC", email: "r1@kopi.example" }), recipient("r1", "Mei Ling", { signingOrder: 1 })]),
    );
    expect(people.map((person) => person.key)).toEqual(["r1", "sender"]);
    expect(people[0]!.name).toBe("Mei Ling and Ng CC");
    expect(lines(people[0]!)).toContain("One email for Ng CC and Mei Ling, with both sets of documents");
    expect(lines(people[0]!)).toContain("Signs: Share transfer.pdf, Signers only.pdf");
    expect(people[0]!.previews.map((preview) => preview.label)).toEqual(["Invitation", "Completion"]);
  });

  it("lists a person who is signer, CC and sender once", () => {
    const people = buildOutboundPlan({
      ...makeInput({}, [recipient("r1", "Mei Ling", { signingOrder: 1 }), recipient("c1", "Mei Ling", { type: "CC", email: "R1@kopi.example" })]),
      senderPerson: { name: "Mei Ling", email: "r1@kopi.example" },
    });
    expect(people.map((person) => [person.key, person.name])).toEqual([["r1", "Mei Ling"]]);
    expect(lines(people[0]!)).toContain("As the sender: every document");
    expect(lines(people[0]!).filter((line) => line.startsWith("On completion"))).toHaveLength(1);
  });

  it("always lists the sender, also with no address to send a copy to", () => {
    const row = byKey(buildOutboundPlan(makeInput()), "sender");
    expect([row.name, row.address, lines(row)]).toEqual(["You, the sender", "No usable email address", ["No copy by email"]]);
  });

  it("never lists a signers-only file for a CC person", () => {
    const people = buildOutboundPlan(makeInput({}, [recipient("r1", "Mei Ling", { signingOrder: 1 }), recipient("c1", "Ng CC", { type: "CC", email: "cc@kopi.example" })]));
    expect(lines(byKey(people, "r1"))).toContain("On completion: Share transfer.pdf, Signers only.pdf");
    expect(lines(byKey(people, "c1"))).toContain("On completion: Share transfer.pdf");
  });

  it("uses custom subject and message in the preview, and never shows a signing path", () => {
    const people = buildOutboundPlan(makeInput({ emailSubject: "Please read: Share", message: "Thanks for your time." }));
    const invite = byKey(people, "r1").previews.find((preview) => preview.label === "Invitation");
    expect(invite?.subject).toBe("Please read: Share");
    expect(invite?.text).toContain("Thanks for your time.");
    expect(JSON.stringify(people)).not.toContain("/s/");
  });
});

describe("the preview's size allowance for the certificate", () => {
  it("does not promise attachments for a file that only fits before the certificate is added", () => {
    const receives = (fileSize: number) => {
      const input = makeInput();
      input.documents = [{ id: "d1", fileName: "Share transfer.pdf", visibility: "EVERYONE", fileSize }];
      input.assignments = [{ recipientId: "r1", documentId: "d1" }];
      return lines(byKey(buildOutboundPlan(input), "r1"));
    };
    expect(receives(MAIL_ATTACHMENT_TOTAL_BYTES - 1000)).toContain("Too large to attach: sent as download links");
    expect(receives(MAIL_ATTACHMENT_TOTAL_BYTES - CERTIFICATE_PAGES_ALLOWANCE_BYTES)).toContain("Certificate of completion as the last pages, attached");
  });

  it("is well above the size of a long certificate", async () => {
    const at = new Date("2026-12-12T02:00:00Z");
    const pdf = await buildCertificatePdf({
      title: "Share transfer 2026",
      certificateId: "CERT1",
      completedAt: at,
      companyName: "Kopi & Co",
      documents: Array.from({ length: 5 }, (_, i) => ({ fileName: "Document " + i + ".pdf", pageCount: 3, originalSha256: "a".repeat(64), signedSha256: "b".repeat(64) })),
      signers: Array.from({ length: 30 }, (_, i) => ({
        name: "Signer " + i, role: "Director", email: "p" + i + "@kopi.example", type: "SIGNER", accessLabel: "Personal link",
        viewedAt: at, consentedAt: at, signedAt: at, ip: "203.0.113.9", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      })),
      events: Array.from({ length: 400 }, () => ({ at, label: "Signed", who: "Signer", ip: "203.0.113.9" })),
    });
    expect(pdf.byteLength * 3).toBeLessThan(CERTIFICATE_PAGES_ALLOWANCE_BYTES);
  });
});

describe("the completion preview of a CC person with no name", () => {
  it("greets no one by part of their address", () => {
    const people = buildOutboundPlan(makeInput({}, [recipient("r1", "Mei Ling", { signingOrder: 1 }), recipient("jane_doe", "jane_doe", { type: "CC" })]));
    const preview = byKey(people, "jane_doe").previews.find((item) => item.label === "Completion");
    expect(preview?.text.startsWith("Share transfer 2026 is complete")).toBe(true);
  });
});
