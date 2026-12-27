import { describe, expect, it } from "vitest";
import { COMPANY_DELETED, DOCUMENT_CHANGED, findSendProblems, type SendSnapshot } from "./find-send-problems";
import { sendProblemsMessage } from "./send-problems-message";

function snapshot(overrides: Partial<SendSnapshot> = {}): SendSnapshot {
  return {
    status: "DRAFT",
    signingOrder: "PARALLEL",
    deliveryMethod: "SHARE_LINK",
    documents: [{ id: "d1", fileName: "Consent letter.pdf" }],
    recipients: [{ id: "r1", name: "Mei Ling Tan", type: "SIGNER", email: "mei.ling@kopi.example", signingOrder: null, signingGroup: null }],
    fields: [{ recipientId: "r1", documentId: "d1", type: "SIGNATURE" }],
    ...overrides,
  };
}

describe("findSendProblems", () => {
  it("passes a complete parallel draft", () => {
    expect(findSendProblems(snapshot())).toEqual([]);
  });

  it("needs at least one document and one signer", () => {
    const codes = findSendProblems(snapshot({ documents: [], recipients: [], fields: [] })).map((p) => p.code);
    expect(codes).toContain("NO_DOCUMENTS");
    expect(codes).toContain("NO_SIGNERS");
  });

  it("says outright which document changed since it was added, also where only one line is shown", () => {
    const problems = findSendProblems(snapshot({ documents: [{ id: "d1", fileName: "Consent letter.pdf", problem: "Consent letter.pdf is a draft again." }] }));
    expect(problems).toEqual([{ code: DOCUMENT_CHANGED, message: "Consent letter.pdf is a draft again.", envelopeDocumentId: "d1" }]);
    expect(sendProblemsMessage(problems)).toBe("Consent letter.pdf is a draft again.");
  });

  it("says outright that the company is deleted", () => {
    const problems = findSendProblems(snapshot({ companyDeleted: true }));
    expect(problems.map((p) => p.code)).toEqual([COMPANY_DELETED]);
    expect(sendProblemsMessage(problems)).toBe("The company of this envelope has been deleted. Restore the company, or choose another one, before sending.");
    expect(findSendProblems(snapshot({ companyDeleted: false }))).toEqual([]);
  });

  it("lets a document that goes along to be read go without a signature, but not an envelope where a signer has none", () => {
    const letter = { id: "d2", fileName: "Cover letter.pdf" };
    const both = (toRead: boolean | null) => snapshot({ documents: [{ id: "d1", fileName: "Consent letter.pdf" }, { ...letter, toRead }] });
    expect(findSendProblems(both(true))).toEqual([]);
    for (const older of [null, false]) expect(findSendProblems(both(older)).map((p) => p.envelopeDocumentId)).toEqual(["d2"]);
    expect(findSendProblems(snapshot({ documents: [{ ...letter, toRead: true }], fields: [] })).length).toBeGreaterThan(0);
  });

  it("flags a document with no signature field", () => {
    const problems = findSendProblems(snapshot({ fields: [] }));
    expect(problems.map((p) => p.code)).toContain("DOCUMENT_WITHOUT_SIGNER");
    expect(problems.find((p) => p.code === "DOCUMENT_WITHOUT_SIGNER")?.envelopeDocumentId).toBe("d1");
    expect(problems.find((p) => p.code === "DOCUMENT_WITHOUT_SIGNER")?.message).toMatch(/^.+\.pdf needs a signature field\.$/);
  });

  it("does not count a date field as a signature, for the signer or for the document", () => {
    const problems = findSendProblems(snapshot({ fields: [{ recipientId: "r1", documentId: "d1", type: "DATE_SIGNED" }] }));
    expect(problems.map((p) => p.code)).toEqual(["DOCUMENT_WITHOUT_SIGNER", "SIGNATURE_MISSING"]);
    expect(problems[1]).toMatchObject({ recipientId: "r1", message: "Mei Ling Tan needs a signature field." });
  });

  it("needs one signature from each signer somewhere, not one on every document", () => {
    const two = snapshot({
      documents: [{ id: "d1", fileName: "Consent letter.pdf" }, { id: "d2", fileName: "Annex.pdf" }],
      recipients: [
        { id: "r1", name: "Mei Ling Tan", type: "SIGNER", email: null, signingOrder: null, signingGroup: null },
        { id: "r2", name: "Ravi Kumar", type: "SIGNER", email: null, signingOrder: null, signingGroup: null },
      ],
      fields: [
        { recipientId: "r1", documentId: "d1", type: "SIGNATURE" },
        { recipientId: "r2", documentId: "d2", type: "SIGNATURE" },
      ],
    });
    expect(findSendProblems(two)).toEqual([]);
  });

  it("needs an email for email delivery only", () => {
    const noEmail = snapshot({ recipients: [{ id: "r1", name: "Mei Ling Tan", type: "SIGNER", email: null, signingOrder: null, signingGroup: null }] });
    expect(findSendProblems(noEmail)).toEqual([]);
    expect(findSendProblems({ ...noEmail, deliveryMethod: "EMAIL" }).map((p) => p.code)).toContain("EMAIL_REQUIRED");
  });

  it("needs an email for a signer who must enter an access code, however the link is delivered", () => {
    const noEmail = snapshot({
      recipients: [{ id: "r1", name: "Mei Ling Tan", type: "SIGNER", email: null, requiresAccessCode: true, signingOrder: null, signingGroup: null }],
    });
    expect(findSendProblems(noEmail)).toEqual([expect.objectContaining({ code: "ACCESS_CODE_EMAIL_REQUIRED", recipientId: "r1" })]);
    const withEmail = snapshot({
      recipients: [{ id: "r1", name: "Mei Ling Tan", type: "SIGNER", email: "mei.ling@kopi.example", requiresAccessCode: true, signingOrder: null, signingGroup: null }],
    });
    expect(findSendProblems(withEmail)).toEqual([]);
  });

  it("needs no address where email is not set up, but refuses a one-time code once, naming the way out", () => {
    const people = (requiresAccessCode: boolean) => snapshot({
      mailOff: true, deliveryMethod: "EMAIL",
      recipients: ["r1", "r2"].map((id) => ({ id, name: "ZZ " + id, type: "SIGNER", email: null, requiresAccessCode, signingOrder: null, signingGroup: null })),
      fields: ["r1", "r2"].map((recipientId) => ({ recipientId, documentId: "d1", type: "SIGNATURE" })),
    });
    expect(findSendProblems(people(false))).toEqual([]);
    expect(findSendProblems(people(true))).toEqual([{ code: "CODE_WITHOUT_EMAIL", message: expect.stringContaining("choose “Signing link only”") }]);
  });

  it("needs a step for sequential and a group for mixed signing", () => {
    expect(findSendProblems(snapshot({ signingOrder: "SEQUENTIAL" })).map((p) => p.code)).toContain("SIGNING_ORDER_MISSING");
    expect(findSendProblems(snapshot({ signingOrder: "MIXED" })).map((p) => p.code)).toContain("GROUP_MISSING");
  });

  it("refuses a envelope that is no longer a draft", () => {
    expect(findSendProblems(snapshot({ status: "SENT" })).map((p) => p.code)).toEqual(["NOT_DRAFT"]);
  });

  it("flags a signer who signs nothing, and ignores CC recipients", () => {
    const withCc = snapshot({
      recipients: [
        { id: "r1", name: "Mei Ling Tan", type: "SIGNER", email: "a@kopi.example", signingOrder: null, signingGroup: null },
        { id: "r2", name: "Copy Only", type: "CC", email: "b@kopi.example", signingOrder: null, signingGroup: null },
      ],
    });
    expect(findSendProblems(withCc)).toEqual([]);
    const idle = snapshot({
      recipients: [{ id: "r1", name: "Idle Signer", type: "SIGNER", email: "c@kopi.example", signingOrder: null, signingGroup: null }],
      fields: [],
    });
    expect(findSendProblems(idle).map((p) => p.code)).toContain("SIGNATURE_MISSING");
  });

  it("refuses a fixed expiry date that has passed, but not a later date or a number of days", () => {
    const now = new Date("2026-12-12T02:00:00Z");
    const past = new Date("2026-12-11T06:00:00Z");
    const lapsed = findSendProblems(snapshot({ expiryDays: null, expiresAt: past }), now);
    expect(lapsed).toEqual([
      { code: "EXPIRY_PASSED", message: "The expiry date of this draft, 11 Dec 2026, 14:00 SGT, has passed. Choose a new expiry in the wizard before sending." },
    ]);
    expect(findSendProblems(snapshot({ expiryDays: null, expiresAt: new Date("2026-12-20T06:00:00Z") }), now)).toEqual([]);
    expect(findSendProblems(snapshot({ expiryDays: 7, expiresAt: past }), now)).toEqual([]);
  });
});
