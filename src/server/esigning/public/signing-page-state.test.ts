import { describe, expect, it } from "vitest";
import { signingPageState, type SigningPageFacts } from "./signing-page-state";

const base: SigningPageFacts = {
  envelopeStatus: "IN_PROGRESS", expiresAt: null, now: new Date("2026-11-25T10:00:00Z"),
  recipientStatus: "NOTIFIED", myTurn: true, consented: true, requiresAccessCode: false, accessVerified: false,
};

describe("signingPageState", () => {
  it("shows the sign form for a turn that is consented", () => {
    expect(signingPageState(base)).toBe("sign");
  });
  it("asks for consent before anything else", () => {
    expect(signingPageState({ ...base, consented: false })).toBe("consent");
  });
  it("asks for the code before consent on a code-protected link", () => {
    expect(signingPageState({ ...base, consented: false, requiresAccessCode: true })).toBe("code");
    expect(signingPageState({ ...base, consented: false, requiresAccessCode: true, accessVerified: true })).toBe("consent");
  });
  it("asks for the code when one is required and not yet verified", () => {
    expect(signingPageState({ ...base, requiresAccessCode: true })).toBe("code");
    expect(signingPageState({ ...base, requiresAccessCode: true, accessVerified: true })).toBe("sign");
  });
  it("shows waiting when it is not the signer's turn", () => {
    expect(signingPageState({ ...base, myTurn: false })).toBe("waiting");
  });
  it("treats past expiry as expired even if the status is still open", () => {
    expect(signingPageState({ ...base, expiresAt: new Date("2026-11-25T09:00:00Z") })).toBe("expired");
  });
  it("keeps showing a completed envelope as completed after its expiry date", () => {
    expect(signingPageState({ ...base, envelopeStatus: "COMPLETED", recipientStatus: "SIGNED", expiresAt: new Date("2026-11-25T09:00:00Z") })).toBe("completed");
  });
  it("tells the signer who declined, and only that signer, that they declined", () => {
    expect(signingPageState({ ...base, envelopeStatus: "DECLINED", recipientStatus: "DECLINED" })).toBe("declined-by-you");
    expect(signingPageState({ ...base, envelopeStatus: "DECLINED", recipientStatus: "NOTIFIED" })).toBe("declined");
  });
  it("lets envelope outcomes win over the signer's own state", () => {
    expect(signingPageState({ ...base, envelopeStatus: "VOIDED", recipientStatus: "SIGNED" })).toBe("voided");
    expect(signingPageState({ ...base, envelopeStatus: "COMPLETED", recipientStatus: "SIGNED" })).toBe("completed");
  });
});
