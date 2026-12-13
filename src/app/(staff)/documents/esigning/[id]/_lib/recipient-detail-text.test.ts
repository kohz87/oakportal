import { describe, expect, it } from "vitest";
import type { EnvelopeRecipientView } from "./envelope-types";
import { recipientDetailText } from "./recipient-detail-text";

const signer = (id: string, patch: object = {}) =>
  ({ id, name: "Signer " + id, type: "SIGNER", status: "QUEUED", signingOrder: null, signingGroup: null, ...patch }) as unknown as EnvelopeRecipientView;

describe("recipientDetailText for a queued signer", () => {
  it("never says an earlier signer is waited for when everyone signs at once", () => {
    const all = [signer("a", { status: "NOTIFIED" }), signer("b")];
    expect(recipientDetailText(all[1]!, all, "PARALLEL")).toBe("Link not sent yet");
  });

  it("names who signs first when signing one by one", () => {
    const all = [signer("a", { status: "NOTIFIED", signingOrder: 1 }), signer("b", { signingOrder: 2 }), signer("c", { signingOrder: 3 })];
    expect(recipientDetailText(all[2]!, all, "SEQUENTIAL")).toBe("Waiting for Signer a and Signer b");
  });

  it("names the earlier group in a grouped envelope, a missing group being A", () => {
    const all = [signer("a", { status: "NOTIFIED" }), signer("b", { signingGroup: "B" }), signer("c", { signingGroup: "B" })];
    expect(recipientDetailText(all[1]!, all, "MIXED")).toBe("Waiting for Signer a");
  });
});
