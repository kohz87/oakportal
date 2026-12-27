import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { groupSamePerson, type PersonRecord } from "./group-same-person";
import { isSameName } from "./is-same-name";

type Row = PersonRecord & { id: string };
const row = (id: string, name: string, contactId: string | null = null, numberKey: string | null = null, contact: { name?: string; number?: string } = {}): Row => ({ id, name, contactId, numberKey, contactName: contact.name ?? null, contactNumberKey: contact.number ?? null });
const ids = (groups: Row[][]) => groups.map((group) => group.map((record) => record.id));

describe("groupSamePerson", () => {
  it("groups records with the same contact, whatever their names", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Ann", "c1"), row("b", "ZZ UX TEST Ann Lee", "c1")]))).toEqual([["a", "b"]]);
  });

  it("joins a record without a contact to the one contact with its ID number and name, on a record or its own", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Ben Ong", "c1", "h1"), row("b", "ONG, Ben ZZ UX TEST", null, "h1")]))).toEqual([["a", "b"]]);
    expect(ids(groupSamePerson([row("b", "ZZ UX TEST Ben", null, "h1"), row("a", "ZZ UX TEST B.", "c1", null, { name: "ZZ UX TEST Ben", number: "h1" })]))).toEqual([["b", "a"]]);
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Cy", "c1", "h1"), row("b", "ZZ UX TEST Cy", "c2", "h1"), row("c", "ZZ UX TEST Cy", null, "h1")]))).toEqual([["a"], ["b"], ["c"]]);
  });

  // Counterexample found (review): one number typed for two people by mistake made them one signer.
  it("never joins two names by one number", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Dan", null, "h1"), row("b", "ZZ UX TEST Eve", null, "h1")]))).toEqual([["a"], ["b"]]);
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Dan", "c1", "h1"), row("b", "ZZ UX TEST Eve", null, "h1")]))).toEqual([["a"], ["b"]]);
  });

  // Counterexample found (review): who was recorded by name only became the contact of that name, and two directors of one name became one signer.
  it("never joins by a name", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Fay"), row("b", "ZZ UX TEST Fay")]))).toEqual([["a"], ["b"]]);
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Gus"), row("b", "ZZ UX TEST Gus", "c1")]))).toEqual([["a"], ["b"]]);
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Ed", null, "h3"), row("b", "ZZ UX TEST Ed")]))).toEqual([["a"], ["b"]]);
  });

  it("whoever is there: one person exactly by the same contact, or the same number and name; nobody lost, in any order", () => {
    const names = ["ZZ Ana Lim", "LIM, zz ana", "ZZ Bo", ""];
    const any = fc.record({ name: fc.constantFrom(...names), contactId: fc.constantFrom(null, null, "c1", "c2"), numberKey: fc.constantFrom(null, "h1", "h2") });
    const contact = fc.record({ name: fc.constantFrom(...names), number: fc.constantFrom(undefined, "h1", "h2") });
    fc.assert(
      fc.property(fc.array(any, { maxLength: 7 }), fc.record({ c1: contact, c2: contact }), (list, own) => {
        const rows = list.map((one, at) => row(String(at), one.name, one.contactId, one.numberKey, one.contactId ? own[one.contactId as "c1" | "c2"] : {}));
        const groups = groupSamePerson(rows);
        expect(groups.flat().map(({ id }) => id).sort()).toEqual(rows.map(({ id }) => id).sort());
        const groupOf = (one: Row) => groups.find((group) => group.includes(one))!;
        const saysOf = (one: Row) => [one.numberKey, one.contactNumberKey].flatMap((number) => (number ? [one.name, one.contactName ?? ""].map((name) => ({ number, name })) : []));
        const agree = (a: Row, b: Row) => saysOf(a).some((x) => saysOf(b).some((y) => x.number === y.number && isSameName(x.name, y.name)));
        for (const group of groups) {
          expect(new Set(group.flatMap(({ contactId }) => contactId ?? [])).size).toBeLessThanOrEqual(1);
          for (const one of group) if (!one.contactId && group.length > 1) expect(group.some((other) => other !== one && agree(one, other))).toBe(true);
        }
        for (const a of rows) for (const b of rows) {
          if (a.contactId && a.contactId === b.contactId) expect(groupOf(a)).toBe(groupOf(b));
          if (!a.contactId && !b.contactId && agree(a, b)) expect(groupOf(a)).toBe(groupOf(b));
        }
        const sorted = (all: Row[][]) => ids(all).map((group) => group.sort().join()).sort();
        expect(sorted(groupSamePerson([...rows].reverse()))).toEqual(sorted(groups));
      }),
      { numRuns: 2000 },
    );
  });
});
