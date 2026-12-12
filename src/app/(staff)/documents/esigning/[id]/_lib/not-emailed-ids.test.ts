import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "./envelope-types";
import { notEmailedIds } from "./not-emailed-ids";
import { recipientDetailText } from "./recipient-detail-text";
import type { EnvelopeRecipientView } from "./envelope-types";

const event = (action: string, extra: object = {}) => ({ action, recipientId: "r1", ...extra }) as unknown as EnvelopeView["events"][number];
const off = event("EMAIL_FAILED", { mail: "invite", notEmailed: true });

describe("notEmailedIds", () => {
  it("names a signer whose invitation never left, until a later email goes to them", () => {
    expect([...notEmailedIds([off])]).toEqual(["r1"]);
    expect([...notEmailedIds([off, event("MANUAL_REMINDER_SENT")])]).toEqual([]);
    expect([...notEmailedIds([off, event("REMINDER_SENT", { notEmailed: true })])]).toEqual(["r1"]);
  });

  it("also names a signer whose invitation failed, only when asked", () => {
    const failed = event("EMAIL_FAILED", { mail: "invite" });
    expect([...notEmailedIds([failed])]).toEqual([]);
    expect([...notEmailedIds([failed], true)]).toEqual(["r1"]);
    expect([...notEmailedIds([failed, event("LINK_RESENT")], true)]).toEqual([]);
  });

  it("does not count an older row that only gave staff the link as a later email", () => {
    expect([...notEmailedIds([off, event("LINK_RESENT", { handedOver: true })])]).toEqual(["r1"]);
  });

  it("changes the signer line from link sent to link ready to share", () => {
    const recipient = { status: "NOTIFIED" } as unknown as EnvelopeRecipientView;
    expect(recipientDetailText(recipient, [], "PARALLEL")).toBe("Link sent");
    expect(recipientDetailText(recipient, [], "PARALLEL", true)).toBe("Link ready to share");
  });
});
