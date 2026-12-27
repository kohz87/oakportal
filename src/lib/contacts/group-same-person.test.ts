import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { groupSamePerson, type PersonRecord } from "./group-same-person";

type Row = PersonRecord & { id: string; name: string };
const row = (id: string, name: string, contactId: string | null = null, idNumberHash: string | null = null, contactIdNumberHash: string | null = null): Row => ({ id, name, contactId, idNumberHash, contactIdNumberHash });
const ids = (groups: Row[][]) => groups.map((group) => group.map((record) => record.id));

describe("groupSamePerson", () => {
  it("groups records with the same contact, whatever their names", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Ann", "c1"), row("b", "ZZ UX TEST Ann Lee", "c1")]))).toEqual([["a", "b"]]);
  });

  it("joins a record without a contact to the one contact with its ID number, on a record or its own", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Ben", "c1", "h1"), row("b", "ZZ UX TEST B.", null, "h1")]))).toEqual([["a", "b"]]);
    expect(ids(groupSamePerson([row("b", "ZZ UX TEST B.", null, "h1"), row("a", "ZZ UX TEST Ben", "c1", null, "h1")]))).toEqual([["b", "a"]]);
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Cy", "c1", "h1"), row("b", "ZZ UX TEST Cy", "c2", "h1"), row("c", "ZZ UX TEST Cy", null, "h1")]))).toEqual([["a"], ["b"], ["c"]]);
  });

  // Counterexample found (review): who was recorded by name only became the contact of that name, and two directors of one name became one signer.
  it("never joins by a name", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Fay"), row("b", "ZZ UX TEST Fay")]))).toEqual([["a"], ["b"]]);
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Gus"), row("b", "ZZ UX TEST Gus", "c1")]))).toEqual([["a"], ["b"]]);
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Ed", null, "h3"), row("b", "ZZ UX TEST Ed")]))).toEqual([["a"], ["b"]]);
  });

  it("whoever is there: one person only by contact or number, whatever the names, nobody lost, in any order", () => {
    const any = fc.record({ name: fc.constantFrom("ZZ Ana", "zz ana", ""), contactId: fc.constantFrom(null, "c1", "c2"), idNumberHash: fc.constantFrom(null, "h1", "h2") });
    fc.assert(
      fc.property(fc.array(any, { maxLength: 7 }), fc.record({ c1: fc.constantFrom(null, "h1", "h2"), c2: fc.constantFrom(null, "h1", "h2") }), (list, own) => {
        const rows = list.map((one, at): Row => ({ ...one, id: String(at), contactIdNumberHash: one.contactId ? own[one.contactId as "c1" | "c2"] : null }));
        const groups = groupSamePerson(rows);
        expect(groups.flat().map(({ id }) => id).sort()).toEqual(rows.map(({ id }) => id).sort());
        for (const group of groups) {
          expect(new Set(group.flatMap(({ contactId }) => contactId ?? [])).size).toBeLessThanOrEqual(1);
          const numbers = (one: Row) => [one.idNumberHash, one.contactIdNumberHash].filter((number) => number);
          for (const one of group) if (!one.contactId && group.length > 1) expect(group.some((other) => other !== one && numbers(other).includes(one.idNumberHash!))).toBe(true);
        }
        const sorted = (all: Row[][]) => ids(all).map((group) => group.sort().join()).sort();
        expect(sorted(groupSamePerson([...rows].reverse()))).toEqual(sorted(groups));
        expect(sorted(groupSamePerson(rows.map((one) => ({ ...one, name: "ZZ Ana" }))))).toEqual(sorted(groups));
      }),
      { numRuns: 1000 },
    );
  });
});
