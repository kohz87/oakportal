import { describe, expect, it } from "vitest";
import { buildCertificateInput } from "./build-certificate-input";
import { certificateEventText } from "./certificate-event-text";
import type { CompletionBundle } from "./load-completion-bundle";

const at = (minute: number) => new Date(Date.UTC(2026, 10, 1, 1, minute));
const event = (action: string, minute: number, extra: Record<string, unknown> = {}) => ({
  action, createdAt: at(minute), recipientId: "r1", ipAddress: "203.0.113.7", metadata: null, ...extra,
});

function input(events: unknown[]) {
  const bundle = {
    envelope: { title: "Share transfer", certificateId: "CERT" },
    companyName: "Kopi Lane Holdings",
    documents: [],
    recipients: [{ id: "r1", name: "Mei Ling Tan", removedAt: null }],
    events,
  } as unknown as CompletionBundle;
  return buildCertificateInput(bundle, [], at(30));
}

describe("certificate lines for staff events", () => {
  it("names the signer it was done to and labels the IP as staff's", () => {
    const { events } = input([event("MANUAL_REMINDER_SENT", 1), event("SIGNED", 2)]);
    expect(certificateEventText(events[0]!)).toContain("Reminder sent · to Mei Ling Tan · staff IP 203.0.113.7");
    expect(certificateEventText(events[1]!)).toContain("Signed · Mei Ling Tan · IP 203.0.113.7");
  });
  it("marks resend, email fix and unlock as staff events", () => {
    const { events } = input([
      event("LINK_RESENT", 1, { metadata: { emailed: true } }),
      event("CORRECTED", 2, { metadata: { change: "email" } }),
      event("CORRECTED", 3, { metadata: { change: "unlocked" } }),
    ]);
    expect(events.map((e) => e.staff)).toEqual([true, true, true]);
    expect(events.map((e) => certificateEventText(e).includes("staff IP"))).toEqual([true, true, true]);
  });
  it("leaves out a resend that sent no mail", () => {
    const { events } = input([event("LINK_RESENT", 1, { metadata: { emailed: false } }), event("LINK_RESENT", 2, { metadata: { emailed: true } })]);
    expect(events).toHaveLength(1);
    expect(events[0]!.label).toBe("Signing link sent again");
  });
  it("shows the time span of a folded run", () => {
    const { events } = input([event("CORRECTED", 1), event("CORRECTED", 5)]);
    expect(events).toHaveLength(1);
    expect(certificateEventText(events[0]!)).toMatch(/09:01-09:05 {2}Corrected \(2 changes\)/);
  });
});
