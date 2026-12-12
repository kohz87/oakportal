import { describe, expect, it } from "vitest";
import { buildOutboundPlan, type OutboundPlanInput } from "./build-outbound-plan";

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
      attachCertificate: true,
      expiresAt: null,
      ...envelope,
    },
    recipients,
    documents: [
      { id: "d1", fileName: "Share transfer.pdf", visibility: "EVERYONE" },
      { id: "d2", fileName: "Signers only.pdf", visibility: "SIGNERS_ONLY" },
    ],
    assignments: [
      { recipientId: "r1", documentId: "d1" },
      { recipientId: "r1", documentId: "d2" },
      { recipientId: "r2", documentId: "d1" },
    ],
    sender,
    linksUnavailable: false,
    now,
  };
}

const byKey = (people: ReturnType<typeof buildOutboundPlan>, key: string) => {
  const person = people.find((item) => item.key === key);
  if (!person) throw new Error("no person " + key);
  return person;
};

describe("buildOutboundPlan", () => {
  it("sends the first signer now and the next one when their turn comes, with the your-turn subject", () => {
    const people = buildOutboundPlan(makeInput());
    expect(byKey(people, "r1").receives).toContain("Invitation email now");
    expect(byKey(people, "r2").receives).toContain("Invitation email when it is their turn");
    expect(byKey(people, "r2").previews[0]).toEqual(expect.objectContaining({ label: "Your turn", subject: "Your turn to sign: Share transfer 2026" }));
  });

  it("shows the link you share, with no invitation preview, on link delivery", () => {
    const people = buildOutboundPlan(
      makeInput({ deliveryMethod: "SHARE_LINK" }, [recipient("r1", "Mei Ling", { email: null, signingOrder: 1 })]),
    );
    expect(people[0]!.address).toBe("Link you share");
    expect(people[0]!.receives).toContain("Link you share, now");
    expect(people[0]!.previews.some((preview) => preview.label === "Invitation")).toBe(false);
  });

  it("says a signer with no address needs one for email delivery, and promises no invitation", () => {
    const people = buildOutboundPlan(makeInput({}, [recipient("r1", "Mei Ling", { email: " ", signingOrder: 1 })]));
    expect(people[0]!.address).toBe("No email address: add one before sending");
    expect(people[0]!.receives.some((line) => line.startsWith("Invitation email") || line.startsWith("Link you share"))).toBe(false);
    expect(people[0]!.previews.some((preview) => preview.label === "Invitation")).toBe(false);
  });

  it("promises a one-time code only to a signer with an address to send it to", () => {
    const code = (email: string) => buildOutboundPlan(makeInput({}, [recipient("r1", "Mei Ling", { email, signingOrder: 1, requiresAccessCode: true })]))[0]!.receives;
    expect(code("mei@kopi.example").some((line) => line.startsWith("One-time code"))).toBe(true);
    expect(code("").some((line) => line.startsWith("One-time code"))).toBe(false);
  });

  it("removes the certificate download line when attachCertificate is off, and CC never gets one", () => {
    const cc = recipient("c1", "Ng CC", { type: "CC", email: "cc@kopi.example" });
    const on = buildOutboundPlan(makeInput({}, [recipient("r1", "Mei Ling", { signingOrder: 1 }), cc]));
    expect(byKey(on, "r1").receives.some((line) => line.startsWith("Certificate download link"))).toBe(true);
    expect(byKey(on, "c1").receives).toContain("Certificate check page only");
    const off = buildOutboundPlan(makeInput({ attachCertificate: false }, [recipient("r1", "Mei Ling", { signingOrder: 1 })]));
    expect(byKey(off, "r1").receives.some((line) => line.startsWith("Certificate download link"))).toBe(false);
  });

  it("says nothing on completion when signers are not told", () => {
    const people = buildOutboundPlan(makeInput({ notifySignersOnCompletion: false }));
    expect(byKey(people, "r1").receives).toContain("Nothing on completion");
  });

  it("gives one email for a signer and a CC who share an address, and previews it once", () => {
    // Ng CC is a CC person at the same address as the signer (r1@kopi.example).
    const people = buildOutboundPlan(
      makeInput({}, [recipient("r1", "Mei Ling", { signingOrder: 1 }), recipient("c1", "Ng CC", { type: "CC", email: "r1@kopi.example" })]),
    );
    expect(byKey(people, "r1").receives).toContain("One email for Mei Ling and Ng CC, with both sets of documents");
    expect(byKey(people, "c1").receives).toContain("One email for Mei Ling and Ng CC, with both sets of documents");
    const completions = people.flatMap((person) => person.previews.filter((preview) => preview.label === "Completion"));
    expect(completions).toHaveLength(1);
  });

  it("never lists a signers-only file for a CC person", () => {
    const people = buildOutboundPlan(makeInput({}, [recipient("r1", "Mei Ling", { signingOrder: 1 }), recipient("c1", "Ng CC", { type: "CC", email: "cc@kopi.example" })]));
    expect(byKey(people, "r1").receives).toContain("On completion: Share transfer.pdf, Signers only.pdf");
    expect(byKey(people, "c1").receives).toContain("On completion: Share transfer.pdf");
  });

  it("uses custom subject and message in the preview, and never shows a signing path", () => {
    const people = buildOutboundPlan(makeInput({ emailSubject: "Please read: Share", message: "Thanks for your time." }));
    const invite = byKey(people, "r1").previews.find((preview) => preview.label === "Invitation");
    expect(invite?.subject).toBe("Please read: Share");
    expect(invite?.text).toContain("Thanks for your time.");
    expect(JSON.stringify(people)).not.toContain("/s/");
  });
});
