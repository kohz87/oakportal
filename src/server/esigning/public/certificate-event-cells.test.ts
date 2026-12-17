import { describe, expect, it } from "vitest";
import { buildCertificateInput } from "./build-certificate-input";
import { certificateEventCells } from "./certificate-event-cells";
import type { CompletionBundle } from "./load-completion-bundle";

const at = (minute: number) => new Date(Date.UTC(2026, 10, 1, 1, minute));
const event = (action: string, minute: number, extra: Record<string, unknown> = {}) => ({
  action, createdAt: at(minute), recipientId: "r1", ipAddress: "203.0.113.7", metadata: null, ...extra,
});

function input(events: unknown[], env: Record<string, unknown> = {}, recipient: Record<string, unknown> = {}) {
  const bundle = {
    envelope: { title: "ZZ UX TEST envelope", certificateId: "CERT", deliveryMethod: "EMAIL", ...env },
    companyName: "ZZ UX TEST Holdings Pte Ltd",
    documents: [],
    recipients: [{ id: "r1", name: "ZZ UX TEST Signer", email: "zz.ux.signer@example.test", removedAt: null, ...recipient }],
    events,
  } as unknown as CompletionBundle;
  return buildCertificateInput(bundle, [], at(30));
}

describe("certificate cells for staff events", () => {
  it("names the signer it was done to and shows no staff IP", () => {
    const { events } = input([event("MANUAL_REMINDER_SENT", 1), event("SIGNED", 2)]);
    expect(certificateEventCells(events[0]!)).toMatchObject({ event: "Reminder sent", details: "to ZZ UX TEST Signer" });
    expect(certificateEventCells(events[1]!)).toMatchObject({ event: "Signed", details: "ZZ UX TEST Signer · IP 203.0.113.7" });
  });
  it("marks resend, email fix and unlock as staff events", () => {
    const { events } = input([
      event("LINK_RESENT", 1, { metadata: { emailed: true } }),
      event("CORRECTED", 2, { metadata: { change: "email" } }),
      event("CORRECTED", 3, { metadata: { change: "unlocked" } }),
    ]);
    expect(events.map((e) => e.staff)).toEqual([true, true, true]);
    expect(events.map((e) => certificateEventCells(e).details.includes("IP"))).toEqual([false, false, false]);
  });
  it("says a link that was not emailed was created for the signer, not sent to them", () => {
    const { events } = input([event("SENT", 1), event("EMAIL_FAILED", 2, { metadata: { mail: "invite", mailOff: true } })]);
    expect(events).toHaveLength(1);
    expect(certificateEventCells(events[0]!)).toMatchObject({ event: "Signing link created", details: "for ZZ UX TEST Signer" });
  });
  it("says a shared link was created when the event says so, and keeps the old wording for an older event", () => {
    const cells = (metadata: unknown) => certificateEventCells(input([event("SENT", 1, { metadata })], { deliveryMethod: "SHARE_LINK" }).events[0]!);
    expect(cells({ shared: true })).toMatchObject({ event: "Signing link created", details: "for ZZ UX TEST Signer" });
    expect(cells(null)).toMatchObject({ event: "Sent for signature", details: "to ZZ UX TEST Signer" });
  });
  it("names a reminder that was in fact the invitation as the invitation", () => {
    for (const action of ["MANUAL_REMINDER_SENT", "REMINDER_SENT", "LINK_RESENT"]) {
      const { events } = input([event(action, 1, { metadata: { emailed: true, sentAs: "your-turn" } })]);
      expect(certificateEventCells(events[0]!).event).toBe("Invitation sent");
    }
  });
  it("leaves out a resend that sent no mail", () => {
    const { events } = input([event("LINK_RESENT", 1, { metadata: { emailed: false } }), event("LINK_RESENT", 2, { metadata: { emailed: true } })]);
    expect(events).toHaveLength(1);
    expect(certificateEventCells(events[0]!).event).toBe("Signing link sent again");
  });
  it("shows no IP on a per-signer SENT or the staff-written CREATED and VOIDED", () => {
    const { events } = input([
      event("CREATED", 0, { recipientId: null }),
      event("SENT", 1),
      event("VOIDED", 2, { recipientId: null, metadata: { reason: "Wrong signer" } }),
    ]);
    expect(certificateEventCells(events[1]!)).toMatchObject({ event: "Sent for signature", details: "to ZZ UX TEST Signer" });
    expect(JSON.stringify(certificateEventCells(events[0]!))).not.toContain("203.0.113.7");
    expect(JSON.stringify(certificateEventCells(events[2]!))).not.toContain("203.0.113.7");
  });
  it("keeps a sequential-activation SENT with no IP reading as sent to the signer", () => {
    const { events } = input([event("SENT", 1, { ipAddress: null })]);
    expect(certificateEventCells(events[0]!)).toMatchObject({ event: "Sent for signature", details: "to ZZ UX TEST Signer" });
  });
  it("reads an automatic reminder as sent to the signer, with no staff IP", () => {
    const { events } = input([event("REMINDER_SENT", 1, { ipAddress: null })]);
    expect(certificateEventCells(events[0]!).details).toBe("to ZZ UX TEST Signer");
  });
  it("leaves out an older LINK_RESENT row (no metadata) on a share-link envelope or a signer without email", () => {
    expect(input([event("LINK_RESENT", 1)], { deliveryMethod: "SHARE_LINK" }).events).toHaveLength(0);
    expect(input([event("LINK_RESENT", 1)], {}, { email: null }).events).toHaveLength(0);
    expect(input([event("LINK_RESENT", 1)]).events).toHaveLength(1);
  });
  it("folds real draft corrections (each carries a change note) but not an unlock or email fix", () => {
    const { events } = input([
      event("CORRECTED", 1, { recipientId: null, metadata: { change: "fields" } }),
      event("CORRECTED", 2, { recipientId: null, metadata: { change: "draft" } }),
      event("CORRECTED", 3, { recipientId: null, metadata: { change: "recipients" } }),
      event("CORRECTED", 4, { metadata: { change: "unlocked" } }),
      event("CORRECTED", 5, { metadata: { change: "email" } }),
    ]);
    expect(events.map((e) => certificateEventCells(e).event)).toEqual(["Draft edited (3 changes)", "Signer unlocked", "Signer email corrected"]);
  });
  it("shows both dates when a folded run crosses midnight", () => {
    const late = (minute: number) => new Date(Date.UTC(2026, 10, 1, 15, 58 + minute));
    const { events } = input([event("CORRECTED", 0, { createdAt: late(0) }), event("CORRECTED", 0, { createdAt: late(5) })]);
    expect(certificateEventCells(events[0]!).date).toMatch(/23:58-\d{1,2} \w+ 2026, 00:03$/);
  });
  it("shows the time span of a folded run in the date cell", () => {
    const { events } = input([event("CORRECTED", 1), event("CORRECTED", 5)]);
    expect(events).toHaveLength(1);
    expect(certificateEventCells(events[0]!)).toMatchObject({ event: "Draft edited (2 changes)" });
    expect(certificateEventCells(events[0]!).date).toMatch(/09:01-09:05$/);
  });
  it("reads pre-send edits as Draft edited and keeps Corrected for a change after the first SENT", () => {
    const { events } = input([
      event("CORRECTED", 1, { recipientId: null, metadata: { change: "fields" } }),
      event("CORRECTED", 2, { recipientId: null, metadata: { change: "recipients" } }),
      event("SENT", 3),
      event("CORRECTED", 4, { recipientId: null, metadata: { change: "fields" } }),
    ]);
    expect(events.map((e) => certificateEventCells(e).event)).toEqual(["Draft edited (2 changes)", "Sent for signature", "Corrected"]);
  });
  it("does not fold draft edits by two staff members from one address", () => {
    const edit = (minute: number, actorUserId: string) =>
      event("CORRECTED", minute, { recipientId: null, actorUserId, metadata: { change: "fields" } });
    const { events } = input([edit(1, "user-1"), edit(2, "user-1"), edit(3, "user-2")]);
    expect(events.map((e) => certificateEventCells(e).event)).toEqual(["Draft edited (2 changes)", "Draft edited"]);
  });
});
