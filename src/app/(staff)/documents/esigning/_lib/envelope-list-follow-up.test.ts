import { describe, expect, it } from "vitest";
import { envelopeReference } from "@/lib/labels/envelope-reference";
import { nextSigners } from "@/server/esigning/next-signers";
import type { EnvelopeFollowUp } from "@/server/esigning/load-envelope-follow-ups";
import { agoText } from "./ago-text";
import { envelopeIdentityLine } from "./envelope-identity-line";
import { envelopeListBackHref } from "./envelope-list-back-href";
import { followUpLines } from "./follow-up-lines";
import { listNotes } from "./list-notes";
import { returnedRowId } from "./returned-row-id";

describe("envelope reference and next signers", () => {
  it("names the last activity as the invitation when a reminder was in fact one", () => {
    const at = new Date("2026-12-12T01:00:00Z");
    const followUp = { next: null, signerNames: [], lastActivity: { action: "MANUAL_REMINDER_SENT", change: null, name: "Mei Ling Tan", at, invitation: true } };
    expect(followUpLines({ sentAt: null, followUp }, at)[0]).toContain("Invitation sent by staff to Mei Ling Tan");
  });

  it("takes the last six characters of the envelope id, in upper case", () => {
    expect(envelopeReference("cmabc123xyz789")).toBe("XYZ789");
  });

  it("counts the waiting signers of a parallel envelope", () => {
    const next = nextSigners("PARALLEL", [
      { name: "A", status: "SIGNED", signingOrder: null },
      { name: "B", status: "NOTIFIED", signingOrder: null },
      { name: "C", status: "VIEWED", signingOrder: null },
    ]);
    expect(next).toEqual({ kind: "pending", count: 2 });
  });

  it("names the next step of a sequential envelope and whether that signer has opened it", () => {
    const next = nextSigners("SEQUENTIAL", [
      { name: "Step one", status: "SIGNED", signingOrder: 1 },
      { name: "Step two", status: "VIEWED", signingOrder: 2 },
      { name: "Step three", status: "QUEUED", signingOrder: 3 },
    ]);
    expect(next).toEqual({ kind: "next", signers: [{ name: "Step two", opened: true }] });
  });

  it("names every unsigned signer in the first group of a mixed envelope", () => {
    const next = nextSigners("MIXED", [
      { name: "A1", status: "NOTIFIED", signingOrder: 1 },
      { name: "A2", status: "QUEUED", signingOrder: 1 },
      { name: "B1", status: "QUEUED", signingOrder: 2 },
    ]);
    expect(next).toEqual({
      kind: "next",
      signers: [
        { name: "A1", opened: false },
        { name: "A2", opened: false },
      ],
    });
  });

  it("is null when every signer has signed", () => {
    expect(nextSigners("SEQUENTIAL", [{ name: "A", status: "SIGNED", signingOrder: 1 }])).toBeNull();
  });
});

describe("identity line and ago text", () => {
  it("shows the reference, the count and the first two names with a count of the rest", () => {
    const followUp = { signerNames: ["A", "B", "C"] };
    expect(envelopeIdentityLine({ id: "cmabc123xyz789", documentCount: 2, followUp })).toBe("Ref XYZ789 · 2 documents · A, B +1");
  });

  it("uses the singular for one document and leaves out the names when there is no follow-up", () => {
    expect(envelopeIdentityLine({ id: "cmabc123xyz789", documentCount: 1 })).toBe("Ref XYZ789 · 1 document");
  });

  it("counts Singapore calendar days, so a time just after midnight there is a day ago", () => {
    expect(agoText(new Date("2026-12-11T15:59:00Z"), new Date("2026-12-11T16:01:00Z"))).toBe("1 day ago");
    expect(agoText(new Date("2026-12-11T02:00:00Z"), new Date("2026-12-11T08:00:00Z"))).toBe("today");
  });
});

describe("follow-up lines", () => {
  const followUp: EnvelopeFollowUp = {
    signerNames: ["Ken Lim", "Mei Ling Tan"],
    next: { kind: "next", signers: [{ name: "Ken Lim", opened: true }] },
    lastActivity: { action: "VIEWED", change: null, name: "Ken Lim", at: new Date("2026-12-11T02:00:00Z") },
  };

  it("gives the next signer, the latest activity and when it was sent for an open envelope", () => {
    const lines = followUpLines({ sentAt: new Date("2026-12-10T02:00:00Z"), followUp }, new Date("2026-12-12T02:00:00Z"));
    expect(lines).toEqual(["Next: Ken Lim (opened)", "Viewed by Ken Lim · 1 day ago", "Sent 2 days ago"]);
  });

  it("says who a reminder went to, not who did it", () => {
    const lastActivity = { action: "REMINDER_SENT", change: null, name: "Ken Lim", at: new Date("2026-12-11T02:00:00Z") };
    const lines = followUpLines({ sentAt: null, followUp: { ...followUp, next: null, lastActivity } }, new Date("2026-12-12T02:00:00Z"));
    expect(lines).toEqual(["Reminder sent to Ken Lim · 1 day ago"]);
  });

  it("says a shared link was created for someone, not sent to them", () => {
    const lastActivity = { action: "SENT", change: null, name: "Ken Lim", at: new Date("2026-12-11T02:00:00Z"), shared: true };
    const lines = followUpLines({ sentAt: null, followUp: { ...followUp, next: null, lastActivity } }, new Date("2026-12-12T02:00:00Z"));
    expect(lines).toEqual(["Signing link created for Ken Lim · 1 day ago"]);
  });

  it("says no email went where email is not set up", () => {
    const lastActivity = { action: "REMINDER_SENT", change: null, name: "Ken Lim", at: new Date("2026-12-11T02:00:00Z"), notEmailed: true };
    const lines = followUpLines({ sentAt: null, followUp: { ...followUp, next: null, lastActivity } }, new Date("2026-12-12T02:00:00Z"));
    expect(lines).toEqual(["Reminder not emailed: email is not set up here (Ken Lim) · 1 day ago"]);
  });

  it("does not overstate an invitation that only may have gone out, or one that failed", () => {
    const line = (extra: object) => {
      const lastActivity = { action: "EMAIL_SENT", change: null, name: "Ken Lim", at: new Date("2026-12-11T02:00:00Z"), mail: "invite" as const, ...extra };
      return followUpLines({ sentAt: null, followUp: { ...followUp, next: null, lastActivity } }, new Date("2026-12-12T02:00:00Z"))[0];
    };
    expect(line({ maybeSent: true })).toBe("Invitation email may have been sent to Ken Lim · 1 day ago");
    expect(line({ action: "EMAIL_FAILED" })).toBe("Invitation email could not be sent to Ken Lim · 1 day ago");
  });

  it("says an older handed-over link was given to staff, not sent", () => {
    const lastActivity = { action: "LINK_RESENT", change: null, name: "Ken Lim", at: new Date("2026-12-11T02:00:00Z"), handedOver: true };
    const lines = followUpLines({ sentAt: null, followUp: { ...followUp, next: null, lastActivity } }, new Date("2026-12-12T02:00:00Z"));
    expect(lines).toEqual(["Link given to staff for Ken Lim · 1 day ago"]);
  });

  it("says whose access code was locked, not that the signer locked it", () => {
    const lastActivity = { action: "ACCESS_CODE_LOCKED", change: null, name: "Ken Lim", at: new Date("2026-12-11T02:00:00Z") };
    const lines = followUpLines({ sentAt: null, followUp: { ...followUp, next: null, lastActivity } }, new Date("2026-12-12T02:00:00Z"));
    expect(lines).toEqual(["Access code locked for Ken Lim · 1 day ago"]);
  });

  it("gives nothing when there is no follow-up", () => {
    expect(followUpLines({ sentAt: null, followUp: null }, new Date("2026-12-12T02:00:00Z"))).toEqual([]);
  });
});

describe("list notes", () => {
  it("gives no note for the plain list", () => {
    expect(listNotes({ tab: "all", q: "" })).toEqual([]);
  });

  it("explains a search and the Needs attention tab", () => {
    const notes = listNotes({ tab: "attn", q: "x" });
    expect(notes).toHaveLength(2);
    expect(notes[0]).toBe("Tab counts are filtered: they show only envelopes matching “x”.");
    expect(notes[1]).toContain("Needs attention lists envelopes a signer declined.");
  });
});

describe("return address and row focus", () => {
  it("keeps a list address with its own query unchanged", () => {
    const href = "/documents/esigning?tab=done&q=a&sort=completedAt&dir=desc&page=2";
    expect(envelopeListBackHref(href)).toBe(href);
  });

  it("sends any other address to the plain list", () => {
    for (const raw of ["https://evil.example", "//evil", "/documents/esigning/../x", "/documents/esigningx?a=1", undefined]) {
      expect(envelopeListBackHref(raw)).toBe("/documents/esigning");
    }
  });

  it("reads the id from a row hash only", () => {
    expect(returnedRowId("#row-abc")).toBe("abc");
    expect(returnedRowId("#x")).toBeNull();
    expect(returnedRowId('#row-a"]')).toBeNull();
  });
});
