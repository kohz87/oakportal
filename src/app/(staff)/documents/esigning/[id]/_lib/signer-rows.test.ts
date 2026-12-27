import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "./envelope-types";
import { signerRows } from "./signer-rows";

const signer = { id: "r1", name: "ZZ Signer One", type: "SIGNER", status: "NOTIFIED", email: "zz.signer@example.test", linkAvailable: true };
const cc = { id: "c1", name: "ZZ Copy Person", type: "CC", status: "QUEUED", email: "zz.copy@example.test" };
const envelopeWith = (recipients: object[]) => ({ id: "e1", status: "SENT", signingOrder: "PARALLEL", recipients, events: [] }) as unknown as EnvelopeView;

describe("signerRows", () => {
  it("returns the signers only, never the CC people", () => {
    expect(signerRows(envelopeWith([cc, signer]), "EMAIL").map((row) => row.id)).toEqual(["r1"]);
    expect(signerRows(envelopeWith([cc]), "EMAIL")).toEqual([]);
  });

  // Regression (third look, C): "Notified" stood beside "No email address".
  it("says Notified only of somebody an email could reach", () => {
    const status = (email: string | null, sendsBy: string, events: object[] = []) => signerRows({ ...envelopeWith([{ ...signer, email }]), deliveryMethod: "EMAIL", events } as unknown as EnvelopeView, sendsBy)[0]!.status;
    const corrected = [{ action: "SENT", recipientId: "r1" }, { action: "CORRECTED", recipientId: "r1", change: "email" }];
    expect(status(null, "SHARE_LINK")).toBe("Link ready");
    expect(status("zz@example.test", "SHARE_LINK", corrected)).toBe("Link ready");
    // With email set up nothing is different.
    expect(status("zz@example.test", "EMAIL")).toBe("NOTIFIED");
    expect(status("zz@example.test", "EMAIL", corrected)).toBe("NOTIFIED");
    // An email that did go out counts, whatever is set up now.
    expect(status("zz@example.test", "SHARE_LINK", [...corrected, { action: "LINK_RESENT", recipientId: "r1" }])).toBe("NOTIFIED");
    expect(status("zz@example.test", "SHARE_LINK")).toBe("NOTIFIED");
  });
});
