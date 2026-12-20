import { describe, expect, it } from "vitest";
import { auditPeople } from "./audit-people";

const recipients = [
  { id: "r1", name: "Ada Tan", type: "SIGNER" },
  { id: "r2", name: "Cy Goh", type: "CC" },
];
const staffNames = new Map([["u1", "Priya Nair"]]);
const none = new Map<string, string>();

function row(action: string, extra: { recipientId?: string | null; actorUserId?: string | null; to?: string; portalUserId?: string; change?: string; draft?: boolean } = {}) {
  return {
    action,
    recipientId: extra.recipientId ?? null,
    actorUserId: extra.actorUserId ?? null,
    ...(extra.to ? { to: extra.to } : {}),
    ...(extra.portalUserId ? { portalUserId: extra.portalUserId } : {}),
    ...(extra.change ? { change: extra.change } : {}),
    ...(extra.draft ? { draft: true } : {}),
  };
}

describe("auditPeople", () => {
  it("an automatic reminder counts for the signer and for System", () => {
    const { rowPeople, options } = auditPeople({ events: [row("REMINDER_SENT", { recipientId: "r1" })], recipients, staffNames, staffEmails: none });
    expect(rowPeople[0]).toEqual(["r:r1", "system"]);
    expect(options.find((o) => o.key === "r:r1")).toEqual({ key: "r:r1", label: "Ada Tan", count: 1 });
    expect(options.find((o) => o.key === "system")).toEqual({ key: "system", label: "System", count: 1 });
  });

  it("a staff resend counts for the signer and for the staff member", () => {
    const { rowPeople, options } = auditPeople({
      events: [row("LINK_RESENT", { recipientId: "r1", actorUserId: "u1" })],
      recipients,
      staffNames,
      staffEmails: none,
    });
    expect(rowPeople[0]).toEqual(["r:r1", "u:u1"]);
    expect(options.find((o) => o.key === "u:u1")?.label).toBe("Priya Nair");
  });

  it("a signature counts only for the signer", () => {
    const { rowPeople } = auditPeople({ events: [row("SIGNED", { recipientId: "r1" })], recipients, staffNames, staffEmails: none });
    expect(rowPeople[0]).toEqual(["r:r1"]);
  });

  it("labels copies, removed people, addresses and former staff, and orders the options", () => {
    const { options } = auditPeople({
      events: [
        row("CC_SENT", { recipientId: "r2" }),
        row("EMAIL_SENT", { to: "Ops@Example.test" }),
        row("SENT", { recipientId: "gone" }),
        row("CORRECTED", { actorUserId: "u9" }),
      ],
      recipients,
      staffNames,
      staffEmails: none,
    });
    expect(options.map((o) => o.key)).toEqual(["r:gone", "r:r2", "to:ops@example.test", "u:u9", "system"]);
    expect(options.find((o) => o.key === "r:r2")?.label).toBe("Cy Goh (copy)");
    expect(options.find((o) => o.key === "to:ops@example.test")?.count).toBe(1);
    expect(options.find((o) => o.key === "u:u9")?.label).toBe("Former team member");
  });

  describe("a team member who is also a signer", () => {
    const koh = { id: "r1", name: "ZZ UX TEST Koh", type: "SIGNER", email: "koh@example.test" };
    const names = new Map([["u1", "ZZ UX TEST Koh"]]);
    const emails = new Map([["u1", "koh@example.test"]]);
    // The shape the app stores: the sender's own rows have an actor, the signer's rows (portal or not) have none.
    const stored = [
      row("SENT", { recipientId: "r1", actorUserId: "u1" }),
      row("VIEWED", { recipientId: "r1" }),
      row("CONSENTED", { recipientId: "r1" }),
      row("SIGNED", { recipientId: "r1" }),
      row("LINK_RESENT", { recipientId: "r1", actorUserId: "u1" }),
    ];

    it("is one option when the account email is the signer's, in any case, counted once per row", () => {
      const { rowPeople, options } = auditPeople({ events: stored, recipients: [koh], staffNames: names, staffEmails: new Map([["u1", " KOH@Example.test "]]) });
      expect(rowPeople.every((keys) => keys.length === 1 && keys[0] === "r:r1")).toBe(true);
      expect(options).toEqual([{ key: "r:r1", label: "ZZ UX TEST Koh", count: 5 }]);
    });

    it("is one option from the signed-in user's id on a portal event, even if the email changed since", () => {
      const events = [...stored, row("SIGNED", { recipientId: "r1", portalUserId: "u1" })];
      const { options } = auditPeople({ events, recipients: [koh], staffNames: names, staffEmails: new Map([["u1", "new@example.test"]]) });
      expect(options.map((o) => o.key)).toEqual(["r:r1"]);
    });

    it("is not merged by a portal user id on a row whose recipient is not there", () => {
      const events = [row("SENT", { recipientId: "r1", actorUserId: "u1" }), row("SIGNED", { recipientId: "gone", portalUserId: "u1" })];
      const { options } = auditPeople({ events, recipients: [koh], staffNames: names, staffEmails: none });
      expect(options.map((o) => o.key)).toEqual(["r:r1", "r:gone", "u:u1"]);
    });

    describe("after the signer's email is corrected", () => {
      const lee = { id: "r2", name: "ZZ UX TEST Lee", type: "SIGNER", email: "koh@example.test" };
      const lee2 = { ...lee, email: "lee@example.test" };
      const viewedThenFixed = [
        row("VIEWED", { recipientId: "r1", portalUserId: "u1" }),
        row("CORRECTED", { recipientId: "r1", change: "email" }),
        row("SENT", { recipientId: "r1", actorUserId: "u1" }),
        row("LINK_RESENT", { recipientId: "r2", actorUserId: "u1" }),
      ];

      it("no longer counts an earlier portal id on that row as proof", () => {
        const { rowPeople, options } = auditPeople({ events: viewedThenFixed, recipients: [{ ...koh, email: "lee@example.test" }, lee2], staffNames: names, staffEmails: none });
        expect(rowPeople[2]).toEqual(["r:r1", "u:u1"]);
        expect(rowPeople[3]).toEqual(["r:r2", "u:u1"]);
        expect(options.some((o) => o.key === "u:u1")).toBe(true);
      });

      it("lets the sender's own signer row win by email instead", () => {
        const { rowPeople } = auditPeople({ events: viewedThenFixed, recipients: [{ ...koh, email: "lee@example.test" }, lee], staffNames: names, staffEmails: emails });
        expect(rowPeople[2]).toEqual(["r:r1", "r:r2"]);
        expect(rowPeople[3]).toEqual(["r:r2"]);
      });

      it("still merges a portal id recorded after the correction", () => {
        const events = [...viewedThenFixed.slice(0, 2), row("SIGNED", { recipientId: "r1", portalUserId: "u1" }), row("SENT", { recipientId: "r2", actorUserId: "u1" })];
        const { rowPeople } = auditPeople({ events, recipients: [{ ...koh, email: "lee@example.test" }, lee2], staffNames: names, staffEmails: none });
        expect(rowPeople[3]).toEqual(["r:r2", "r:r1"]);
      });

      it("ignores a correction of something other than the email", () => {
        const events = [row("VIEWED", { recipientId: "r1", portalUserId: "u1" }), row("CORRECTED", { recipientId: "r1", change: "name" }), row("SENT", { actorUserId: "u1" })];
        expect(auditPeople({ events, recipients: [koh], staffNames: names, staffEmails: none }).rowPeople[2]).toEqual(["r:r1"]);
      });
    });

    it("does not let the first of two portal recipients win; it falls back to the email", () => {
      const other = { id: "r2", name: "ZZ UX TEST Lee", type: "SIGNER", email: "lee@example.test" };
      const events = [row("VIEWED", { recipientId: "r2", portalUserId: "u1" }), row("VIEWED", { recipientId: "r1", portalUserId: "u1" }), row("SENT", { actorUserId: "u1" })];
      expect(auditPeople({ events, recipients: [koh, other], staffNames: names, staffEmails: emails }).rowPeople[2]).toEqual(["r:r1"]);
      expect(auditPeople({ events, recipients: [koh, other], staffNames: names, staffEmails: none }).rowPeople[2]).toEqual(["u:u1"]);
    });

    it("prefers the one matching signer over a copy for the same email, whichever row comes first", () => {
      const copy = { id: "r2", name: "ZZ UX TEST Koh", type: "CC", email: "koh@example.test" };
      for (const recipients of [[koh, copy], [copy, koh]]) {
        const { rowPeople } = auditPeople({ events: [row("SENT", { recipientId: "r1", actorUserId: "u1" })], recipients, staffNames: names, staffEmails: emails });
        expect(rowPeople[0]).toEqual(["r:r1"]);
      }
    });

    it("takes a copy only when no signer matches and exactly one copy does", () => {
      const copy = (id: string) => ({ id, name: "ZZ UX TEST Koh", type: "CC", email: "koh@example.test" });
      const events = [row("SENT", { actorUserId: "u1" })];
      const one = auditPeople({ events, recipients: [{ ...koh, email: "x@example.test" }, copy("r2")], staffNames: names, staffEmails: emails });
      expect(one.rowPeople[0]).toEqual(["r:r2"]);
      const two = auditPeople({ events, recipients: [copy("r2"), copy("r3")], staffNames: names, staffEmails: emails });
      expect(two.rowPeople[0]).toEqual(["u:u1"]);
    });

    it("is not merged when two signers share the address, even in different case", () => {
      const twin = { ...koh, id: "r2", name: "ZZ UX TEST Twin", email: "KOH@example.test" };
      const { rowPeople } = auditPeople({ events: [row("SENT", { actorUserId: "u1" })], recipients: [koh, twin], staffNames: names, staffEmails: emails });
      expect(rowPeople[0]).toEqual(["u:u1"]);
    });

    it("stay two options, told apart, when only the names are equal", () => {
      const { options } = auditPeople({
        events: [row("SENT", { recipientId: "r1", actorUserId: "u1" }), row("LINK_RESENT", { recipientId: "r1", actorUserId: "u1" })],
        recipients: [koh],
        staffNames: names,
        staffEmails: new Map([["u1", "other@example.test"]]),
      });
      expect(options.map((o) => o.label)).toEqual(["ZZ UX TEST Koh (signer)", "ZZ UX TEST Koh (team)"]);
    });

    it("keeps the signer's plain name when the equal-named team member only has draft edits", () => {
      const events = [row("SIGNED", { recipientId: "r1" }), row("CORRECTED", { actorUserId: "u1", draft: true })];
      const { options } = auditPeople({ events, recipients: [koh], staffNames: names, staffEmails: none });
      expect(options.map((o) => o.label)).toEqual(["ZZ UX TEST Koh", "ZZ UX TEST Koh (team)"]);
    });
  });

  describe("options with the same name", () => {
    it("number copies and removed people without repeating the word", () => {
      const twins = [{ id: "r1", name: "ZZ UX TEST Koh", type: "CC" }, { id: "r2", name: "ZZ UX TEST Koh", type: "CC" }];
      const copies = auditPeople({ events: [row("SIGNED", { recipientId: "r1" }), row("SIGNED", { recipientId: "r2" })], recipients: twins, staffNames, staffEmails: none });
      expect(copies.options.map((o) => o.label)).toEqual(["ZZ UX TEST Koh (copy)", "ZZ UX TEST Koh (copy 2)"]);
      const gone = auditPeople({ events: [row("SIGNED", { recipientId: "x" }), row("SIGNED", { recipientId: "y" })], recipients: [], staffNames, staffEmails: none });
      expect(gone.options.map((o) => o.label)).toEqual(["Removed person", "Removed person 2"]);
    });
  });
});
