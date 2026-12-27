import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "../_lib/envelope-types";
import { AuditTrailCard } from "./AuditTrailCard";

const event = (action: string, recipientId: string, mail: string | null = null) => ({ action, recipientId, mail, maybeSent: false, change: null, createdAt: new Date("2026-12-12T02:00:00Z") });
const envelope = {
  recipients: [{ id: "r1", name: "Mei Ling Tan" }, { id: "r2", name: "Arun Nair" }],
  events: [event("SENT", "r1"), event("SENT", "r2"), event("EMAIL_FAILED", "r1", "invite")],
};

describe("AuditTrailCard", () => {
  it("does not say a link was sent to a signer whose invitation failed", () => {
    const out = renderToStaticMarkup(<AuditTrailCard envelope={envelope as unknown as EnvelopeView} sendsBy="EMAIL" staffNames={new Map()} staffEmails={new Map()} />);
    expect(out).toContain("Signing link created");
    expect(out).toContain("Invitation email could not be sent");
    // The other signer's line is unchanged.
    expect(out.split("Link sent")).toHaveLength(2);
  });

  it("does the same for a link made by a reminder or resend whose mail failed", () => {
    for (const mail of ["reminder", "resend"]) {
      const events = [event("SENT", "r1", mail), event("EMAIL_FAILED", "r1", mail), event("SENT", "r2", mail)];
      const out = renderToStaticMarkup(<AuditTrailCard envelope={{ ...envelope, events } as unknown as EnvelopeView} sendsBy="EMAIL" staffNames={new Map()} staffEmails={new Map()} />);
      expect(out.split("Signing link created")).toHaveLength(2);
      expect(out.split("Link sent")).toHaveLength(2);
    }
  });

  it("names the address of a completion copy that belongs to no recipient", () => {
    const events = [{ ...event("EMAIL_SENT", "r1", "completion"), recipientId: null, to: "office@example.test" }];
    const out = renderToStaticMarkup(<AuditTrailCard envelope={{ ...envelope, events } as unknown as EnvelopeView} sendsBy="EMAIL" staffNames={new Map()} staffEmails={new Map()} />);
    expect(out).toContain("office@example.test");
  });

  it("says a shared link was created, never sent", () => {
    const events = [event("SENT", "r1"), event("SENT", "r2")];
    const out = renderToStaticMarkup(<AuditTrailCard envelope={{ ...envelope, deliveryMethod: "SHARE_LINK", events } as unknown as EnvelopeView} sendsBy="SHARE_LINK" staffNames={new Map()} staffEmails={new Map()} />);
    expect(out.split("Signing link created")).toHaveLength(3);
    expect(out).not.toContain("Link sent");
  });

  it("names a reminder that was in fact the invitation as the invitation", () => {
    const events = [{ ...event("MANUAL_REMINDER_SENT", "r1"), invitation: true }];
    const out = renderToStaticMarkup(<AuditTrailCard envelope={{ ...envelope, events } as unknown as EnvelopeView} sendsBy="EMAIL" staffNames={new Map()} staffEmails={new Map()} />);
    expect(out).toContain("Invitation sent by staff");
    expect(out).not.toContain("Reminder");
  });

  it("says no invitation email went where email is not set up", () => {
    const events = [event("SENT", "r1"), { ...event("EMAIL_FAILED", "r1", "invite"), notEmailed: true }];
    const out = renderToStaticMarkup(<AuditTrailCard envelope={{ ...envelope, events } as unknown as EnvelopeView} sendsBy="EMAIL" staffNames={new Map()} staffEmails={new Map()} />);
    expect(out).toContain("Signing link created");
    expect(out).toContain("No invitation email: email is not set up here");
    expect(out).not.toContain("could not be sent");
  });
});

// Regression (third look, C): "Link sent" stood there before anybody had the link of a signer without an address, where email is not set up.
describe("AuditTrailCard where no email can go", () => {
  const trail = (email: string | null, sendsBy: string, events = [event("SENT", "r1")]) =>
    renderToStaticMarkup(<AuditTrailCard envelope={{ deliveryMethod: "EMAIL", recipients: [{ id: "r1", name: "ZZ Tan", email }], events } as unknown as EnvelopeView} sendsBy={sendsBy} staffNames={new Map()} staffEmails={new Map()} />);

  it("says the link was created for whoever has no address, also once the envelope is over, and keeps the rest", () => {
    for (const sendsBy of ["SHARE_LINK", "EMAIL"]) {
      expect(trail(null, sendsBy)).toContain("Signing link created");
      expect(trail(null, sendsBy)).not.toContain("Link sent");
    }
    expect(trail("zz.tan@example.test", "EMAIL")).toContain("Link sent");
  });

  it("says it too for an address typed after sending that nothing was emailed to", () => {
    const events = [event("SENT", "r1"), { ...event("CORRECTED", "r1"), change: "email" as never }];
    expect(trail("zz.tan@example.test", "SHARE_LINK", events)).not.toContain("Link sent");
    expect(trail("zz.tan@example.test", "EMAIL", events)).toContain("Link sent");
  });
});

describe("AuditTrailCard filter", () => {
  const rows = (events: object[], staffNames = new Map<string, string>()) =>
    renderToStaticMarkup(<AuditTrailCard envelope={{ ...envelope, events } as unknown as EnvelopeView} sendsBy="EMAIL" staffNames={staffNames} staffEmails={new Map()} />);

  it("offers each signer, staff by name and System, with their counts", () => {
    const events = [{ ...event("SENT", "r1"), actorUserId: "u1" }, { ...event("SIGNED", "r2"), actorUserId: null }, { ...event("REMINDER_SENT", "r1"), actorUserId: null }];
    const out = rows(events, new Map([["u1", "Priya Raman"]]));
    for (const option of ["Everyone", "Mei Ling Tan (2)", "Arun Nair (1)", "Priya Raman (1)", "System (1)"]) expect(out).toContain(option);
    expect(out).toContain("3 entries");
  });

  it("carries the exact time as a tooltip", () => {
    expect(rows([event("SIGNED", "r1")])).toContain('title="12 Dec 2026, 10:00');
  });

  it("keeps a new expiry and new reminder settings in view, not behind Show draft changes", () => {
    const out = rows([{ ...event("CORRECTED", "r1"), change: "expiry_changed" }, { ...event("CORRECTED", "r1"), change: "reminders_changed" }]);
    expect(out).toContain("Expiry date changed");
    expect(out).toContain("Reminder settings changed");
  });

  it("says when a signer signed from Oakportal with the saved signature", () => {
    const events = [{ ...event("SIGNED", "r1"), portal: true, savedSignature: true }];
    const out = renderToStaticMarkup(<AuditTrailCard envelope={{ ...envelope, events } as unknown as EnvelopeView} sendsBy="EMAIL" staffNames={new Map()} staffEmails={new Map()} />);
    expect(out).toContain("Signed with saved signature (signed in to Oakportal)");
  });
});
