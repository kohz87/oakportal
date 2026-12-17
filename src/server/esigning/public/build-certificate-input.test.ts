import { describe, expect, it } from "vitest";
import { buildCertificateInput } from "./build-certificate-input";

describe("buildCertificateInput", () => {
  it("withholds the names of signers-only documents but keeps their hashes", () => {
    const bundle = {
      envelope: { title: "Loan", certificateId: "C1", deliveryMethod: "EMAIL" },
      companyName: "Kopi Lane Holdings Pte. Ltd.",
      recipients: [],
      events: [],
      documents: [
        { id: "d1", fileName: "Facility letter.pdf", pageCount: 2, originalHash: "o1", visibility: "EVERYONE" },
        { id: "d2", fileName: "Loan agreement - Mei Ling Tan.pdf", pageCount: 1, originalHash: "o2", visibility: "SIGNERS_ONLY" },
      ],
    };
    const input = buildCertificateInput(bundle as never, [{ documentId: "d1", signedSha256: "s1" }, { documentId: "d2", signedSha256: "s2" }], new Date());
    expect(input.documents.map((d) => d.fileName)).toEqual(["Facility letter.pdf", "Restricted document 1 (signers of that document only)"]);
    expect(input.documents[1]).toMatchObject({ originalSha256: "o2", signedSha256: "s2", pageCount: 1 });
  });

  it("leaves mail outcomes out, and says who the reminder before expiry went to", () => {
    const at = new Date("2026-12-12T02:00:00Z");
    const event = (action: string, metadata: unknown = null) => ({ action, createdAt: at, recipientId: "r1", ipAddress: "203.0.113.5", actorUserId: null, metadata });
    const bundle = {
      envelope: { title: "Loan", certificateId: "C1", deliveryMethod: "EMAIL" },
      companyName: null,
      recipients: [{ id: "r1", name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", removedAt: null }],
      events: [event("EXPIRY_REMINDER_SENT"), event("EMAIL_SENT", { mail: "invite", maybeSent: true }), event("EMAIL_FAILED", { mail: "reminder" }), event("EMAIL_SENT", { mail: "completion" }), event("EMAIL_FAILED", { mail: "completion" })],
      documents: [],
    };
    const lines = buildCertificateInput(bundle as never, [], at).events;
    expect(lines.map((line) => line.label)).toEqual(["Reminder sent"]);
    expect(lines[0]).toMatchObject({ who: "Mei Ling Tan", to: true });
  });

  it("leaves out a failed attempt at making the files, and never says a failed invitation was sent", () => {
    const at = new Date("2026-12-12T02:00:00Z");
    const event = (action: string, recipientId: string | null, metadata: unknown = null) => ({ action, createdAt: at, recipientId, ipAddress: null, actorUserId: null, metadata });
    const signer = (id: string) => ({ id, name: id, email: id + "@kopi.example", type: "SIGNER", removedAt: null });
    const bundle = {
      envelope: { title: "Loan", certificateId: "C1", deliveryMethod: "EMAIL" },
      companyName: null,
      recipients: [signer("mei"), signer("wei")],
      events: [event("SENT", "mei"), event("SENT", "wei"), event("EMAIL_FAILED", "wei", { mail: "invite" }), event("PDF_GENERATION_FAILED", null)],
      documents: [],
    };
    const lines = buildCertificateInput(bundle as never, [], at).events;
    expect(lines.map((line) => [line.who, line.label])).toEqual([["mei", "Sent for signature"], ["wei", "Signing link created"]]);
  });

  it("passes the verification address through, and has none unless given one", () => {
    const bundle = { envelope: { title: "Loan", certificateId: "C1", deliveryMethod: "EMAIL" }, companyName: null, recipients: [], events: [], documents: [] };
    expect(buildCertificateInput(bundle as never, [], new Date()).verifyUrl).toBeNull();
    expect(buildCertificateInput(bundle as never, [], new Date(), "https://sign.example.test/verify/C1").verifyUrl).toBe("https://sign.example.test/verify/C1");
  });

  it("shows a CC person who has no name as CC, never as part of their address, and keeps a real name", () => {
    const at = new Date("2026-12-12T02:00:00Z");
    const cc = (id: string, name: string, email: string) => ({ id, name, role: null, email, type: "CC", removedAt: null });
    const bundle = {
      envelope: { title: "ZZ UX TEST", certificateId: "C1", deliveryMethod: "EMAIL" },
      companyName: null,
      recipients: [cc("r1", "jane_doe", "jane_doe@example.test"), cc("r2", "ZZ UX TEST Copy", "zz.copy@example.test")],
      events: [{ action: "SENT", createdAt: at, recipientId: "r1", ipAddress: null, actorUserId: null, metadata: null }],
      documents: [],
    };
    const input = buildCertificateInput(bundle as never, [], at, null, "ZZ UX TEST Firm");
    expect(input.signers.map((s) => [s.name, s.role])).toEqual([["CC", null], ["ZZ UX TEST Copy", null]]);
    expect(input.events[0]!.who).toBe("CC (jane_doe@example.test)");
    expect(input.firmName).toBe("ZZ UX TEST Firm");
  });

  it("carries each signer's stored colour, so it does not shift when another was removed", () => {
    const signer = { id: "r1", name: "ZZ UX TEST", role: null, email: "zz@example.test", type: "SIGNER", removedAt: null, colorTag: "#0E9F6E" };
    const bundle = { envelope: { title: "ZZ UX TEST", certificateId: "C1", deliveryMethod: "EMAIL" }, companyName: null, recipients: [signer], events: [], documents: [] };
    expect(buildCertificateInput(bundle as never, [], new Date()).signers[0]!.color).toBe("#0E9F6E");
  });

  it("keeps the corrections of two CC people with no name apart", () => {
    const at = new Date("2026-12-12T02:00:00Z");
    const cc = (id: string) => ({ id, name: id, role: null, email: id + "@example.test", type: "CC", removedAt: null });
    const corrected = (recipientId: string) => ({ action: "CORRECTED", createdAt: at, recipientId, ipAddress: "203.0.113.5", actorUserId: "u1", metadata: null });
    const bundle = {
      envelope: { title: "ZZ UX TEST", certificateId: "C1", deliveryMethod: "EMAIL" },
      companyName: null,
      recipients: [cc("jane_doe"), cc("john_doe")],
      events: [corrected("jane_doe"), corrected("john_doe")],
      documents: [],
    };
    const who = buildCertificateInput(bundle as never, [], at).events.map((line) => line.who);
    expect(who).toEqual(["CC (jane_doe@example.test)", "CC (john_doe@example.test)"]);
  });

});
