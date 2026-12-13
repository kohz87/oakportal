import { describe, expect, it } from "vitest";
import { linkModeEmails } from "./link-mode-emails";

const all = { access: "code" as const, notifySignersOnCompletion: true, copyCcOnCompletion: true, signerEmails: ["mei@kopi.example"], ccCount: 1, senderMailed: true };

describe("linkModeEmails", () => {
  it("still lists the sender's own copy when every option is off", () => {
    expect(linkModeEmails({ ...all, access: "link", notifySignersOnCompletion: false, copyCcOnCompletion: false })).toEqual([
      "A copy to you, when everyone has signed.",
    ]);
  });

  it("promises no copy to a sender with no usable address", () => {
    expect(linkModeEmails({ ...all, access: "link", notifySignersOnCompletion: false, copyCcOnCompletion: false, senderMailed: false })).toEqual([]);
  });

  it("lists the emails in order when all are on", () => {
    expect(linkModeEmails(all)).toEqual([
      "One-time codes, when a signer opens their link.",
      "Signed copies to signers with an email address, when everyone has signed.",
      "A copy to people in CC, when everyone has signed.",
      "A copy to you, when everyone has signed.",
    ]);
  });

  it("leaves out the signer copy when no signer has an email address", () => {
    const lines = linkModeEmails({ ...all, signerEmails: ["", "  "] });
    expect(lines.some((line) => line.startsWith("Signed copies"))).toBe(false);
  });

  it("leaves out the CC copy when there is no CC person", () => {
    const lines = linkModeEmails({ ...all, ccCount: 0 });
    expect(lines.some((line) => line.startsWith("A copy to people in CC"))).toBe(false);
  });
});
