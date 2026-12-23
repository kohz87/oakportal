import { describe, expect, it } from "vitest";
import { sentMessage } from "./sent-message";

const all = { notMailed: [], notRecorded: [], mailOff: false, changed: [], now: null };

describe("sentMessage", () => {
  it("is empty when all went as it should", () => expect(sentMessage({ ...all, status: "sent" })).toBe(""));

  it("says who got no email, also when it had gone out before", () => {
    expect(sentMessage({ ...all, status: "already", notMailed: ["ZZ Tan"] })).toBe("It was sent before, so it was not sent again. The email to ZZ Tan did not go out. Send it again from the envelope.");
    expect(sentMessage({ ...all, status: "already", notMailed: ["ZZ Tan"], mailOff: true })).toContain("Email is not set up, so nobody got an email.");
  });

  it("says for whom no email is recorded", () => {
    expect(sentMessage({ ...all, status: "already", notRecorded: ["ZZ Tan", "ZZ Lim"] })).toBe("It was sent before, so it was not sent again. No email is recorded for ZZ Tan and ZZ Lim. Send it again from the envelope.");
  });

  it("says what is different in each document, and in who signs", () => {
    const one = { id: "a", title: "ZZ Letter", revision: 2, what: ["the wording"] };
    expect(sentMessage({ ...all, status: "changed", changed: [one] })).toBe("ZZ Letter is not as you saw it (the wording). Look at it before it goes out.");
    const now = { what: ["who signs"], seal: { documents: {}, signers: {} }, signers: [], documents: [] };
    expect(sentMessage({ ...all, status: "changed", changed: [{ ...one, what: ["A", "B", "C", "D", "E"] }], now })).toBe("ZZ Letter is not as you saw it (A, B, C and 2 more). Who signs is not as you saw it (who signs). Look at them before they go out.");
  });

  it("calls an envelope that is over by its name, never sent", () => {
    expect(sentMessage({ ...all, status: "voided" })).toBe("This envelope was sent before and was voided, so nothing was sent now.");
    expect(sentMessage({ ...all, status: "declined" })).toBe("This envelope was sent before and a signer declined, so nothing was sent now.");
    expect(sentMessage({ ...all, status: "expired" })).toBe("This envelope was sent before and has expired, so nothing was sent now.");
  });
});
