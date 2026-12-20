import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { auditPeople } from "./audit-people";

const NAMES = ["ZZ UX TEST Ada", "ZZ UX TEST Bo", "ZZ UX TEST Ada (copy)", "System"];
const ACTIONS = ["SENT", "VIEWED", "CONSENTED", "SIGNED", "LINK_RESENT", "REMINDER_SENT", "EMAIL_SENT", "CORRECTED"];
const recipientArb = fc.record({
  id: fc.constantFrom("r1", "r2", "r3"),
  name: fc.constantFrom(...NAMES),
  type: fc.constantFrom("SIGNER", "CC"),
  email: fc.constantFrom("a@example.test", "A@Example.test", "b@example.test", null),
});
const eventArb = fc.record({
  action: fc.constantFrom(...ACTIONS),
  recipientId: fc.constantFrom("r1", "r2", "r3", "gone", null),
  actorUserId: fc.constantFrom("u1", "u2", "u3", null),
  to: fc.constantFrom("x@example.test", "X@example.test", undefined),
  portalUserId: fc.constantFrom("u1", "u2", "u3", undefined),
  draft: fc.boolean(),
});
const inputArb = fc.record({
  events: fc.array(eventArb, { maxLength: 25 }),
  recipients: fc.uniqueArray(recipientArb, { selector: (r) => r.id, maxLength: 3 }),
  names: fc.array(fc.constantFrom(...NAMES, undefined), { minLength: 3, maxLength: 3 }),
  emails: fc.array(fc.constantFrom("a@example.test", "b@EXAMPLE.test", "q@example.test", undefined), { minLength: 3, maxLength: 3 }),
});

type Input = typeof inputArb extends fc.Arbitrary<infer T> ? T : never;

function run(input: Input) {
  const ids = ["u1", "u2", "u3"];
  const staffNames = new Map(ids.flatMap((id, i) => (input.names[i] ? [[id, input.names[i]!] as const] : [])));
  const staffEmails = new Map(ids.flatMap((id, i) => (input.emails[i] ? [[id, input.emails[i]!] as const] : [])));
  return auditPeople({ events: input.events, recipients: input.recipients, staffNames, staffEmails });
}

describe("auditPeople properties", () => {
  it("no two options share a label", () => {
    fc.assert(fc.property(inputArb, (input) => {
      const labels = run(input).options.map((o) => o.label);
      expect(new Set(labels).size).toBe(labels.length);
    }));
  });

  it("each row carries a key once, and each option's count is the rows that carry it", () => {
    fc.assert(fc.property(inputArb, (input) => {
      const { rowPeople, options } = run(input);
      expect(rowPeople).toHaveLength(input.events.length);
      for (const keys of rowPeople) expect(new Set(keys).size).toBe(keys.length);
      for (const option of options) expect(option.count).toBe(rowPeople.filter((keys) => keys.includes(option.key)).length);
      expect(new Set(options.map((o) => o.key)).size).toBe(options.length);
    }));
  });

  it("merging never loses a row from Everyone, and every row names someone unless it is a draft edit by nobody", () => {
    fc.assert(fc.property(inputArb, (input) => {
      const { rowPeople, options } = run(input);
      const offered = new Set(options.map((o) => o.key));
      rowPeople.forEach((keys, i) => {
        for (const key of keys) expect(offered.has(key)).toBe(true);
        const event = input.events[i]!;
        if (event.recipientId || event.actorUserId) expect(keys.length).toBeGreaterThan(0);
      });
      // A person's count never exceeds the number of rows.
      for (const option of options) expect(option.count).toBeLessThanOrEqual(input.events.length);
    }));
  });

  // One staff user (u1) against a recipient list; the other people are unrelated.
  const othersArb = fc.uniqueArray(fc.record({ id: fc.constantFrom("r2", "r3"), type: fc.constantFrom("SIGNER", "CC") }), { selector: (r) => r.id, maxLength: 2 });
  const actorEventArb = fc.record({
    action: fc.constantFrom(...ACTIONS),
    recipientId: fc.constantFrom("r1", "r2", "r3", "gone", null),
    actorUserId: fc.constantFrom("u1", "u2", null),
    change: fc.constantFrom("email", "name", null),
    draft: fc.boolean(),
  });

  it("a staff user whose email matches exactly one signer (or, with no signer, one copy) never gets their own option, and all their rows carry that signer", () => {
    fc.assert(fc.property(
      fc.record({ type: fc.constantFrom("SIGNER", "CC"), others: othersArb, events: fc.array(actorEventArb, { maxLength: 15 }), shout: fc.boolean() }),
      ({ type, others, events, shout }) => {
        // r1 is the match; the others hold other addresses. When r1 is only a copy, no signer may share the address.
        const recipients = [
          { id: "r1", name: "ZZ UX TEST Ada", type, email: "ada@example.test" },
          ...others.map((o) => ({ id: o.id, name: "ZZ UX TEST Ada", type: o.type, email: o.id + "@example.test" })),
        ];
        const staffEmails = new Map([["u1", shout ? " ADA@Example.test" : "ada@example.test"]]);
        const { rowPeople, options } = auditPeople({ events, recipients, staffNames: new Map([["u1", "ZZ UX TEST Ada"]]), staffEmails });
        expect(options.some((o) => o.key === "u:u1")).toBe(false);
        events.forEach((event, i) => {
          if (event.actorUserId === "u1") expect(rowPeople[i]).toContain("r:r1");
          expect(rowPeople[i]!.includes("u:u1")).toBe(false);
        });
      },
    ));
  });

  it("a staff user with no proof keeps their own option, even when every name is equal", () => {
    fc.assert(fc.property(
      fc.record({ recipients: fc.uniqueArray(fc.record({ id: fc.constantFrom("r1", "r2", "r3"), type: fc.constantFrom("SIGNER", "CC"), email: fc.constantFrom("a@example.test", "b@example.test", null) }), { selector: (r) => r.id, maxLength: 3 }), events: fc.array(actorEventArb, { maxLength: 15 }), email: fc.constantFrom("zz@example.test", undefined) }),
      ({ recipients, events, email }) => {
        const named = recipients.map((r) => ({ ...r, name: "ZZ UX TEST Ada" }));
        // No event carries a portal user id, and the account email matches no recipient.
        const staffEmails = new Map(email ? [["u1", email]] : []);
        const { rowPeople, options } = auditPeople({ events, recipients: named, staffNames: new Map([["u1", "ZZ UX TEST Ada"]]), staffEmails });
        const mine = events.flatMap((event, i) => (event.actorUserId === "u1" ? [i] : []));
        for (const i of mine) expect(rowPeople[i]).toContain("u:u1");
        expect(options.some((o) => o.key === "u:u1")).toBe(mine.length > 0);
        const labels = options.map((o) => o.label);
        expect(new Set(labels).size).toBe(labels.length);
      },
    ));
  });

  it("a portal user id merges that user into the recipient unless the recipient's email was corrected after it, whatever their email", () => {
    fc.assert(fc.property(
      fc.record({ events: fc.array(actorEventArb, { maxLength: 10 }), email: fc.constantFrom("zz@example.test", undefined) }),
      ({ events, email }) => {
        const recipients = [{ id: "r1", name: "ZZ UX TEST Ada", type: "SIGNER", email: null }];
        const withProof = [{ action: "SIGNED", recipientId: "r1", actorUserId: null, portalUserId: "u1", change: null }, ...events];
        const { rowPeople, options } = auditPeople({ events: withProof, recipients, staffNames: new Map([["u1", "ZZ UX TEST Ada"]]), staffEmails: new Map(email ? [["u1", email]] : []) });
        const corrected = events.some((event) => event.action === "CORRECTED" && event.change === "email" && event.recipientId === "r1");
        const mine = withProof.flatMap((event, i) => (event.actorUserId === "u1" ? [i] : []));
        expect(options.some((o) => o.key === "u:u1")).toBe(corrected && mine.length > 0);
        for (const i of mine) expect(rowPeople[i]).toContain(corrected ? "u:u1" : "r:r1");
      },
    ));
  });
});
