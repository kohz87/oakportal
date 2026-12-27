import fc from "fast-check";
import { expect, it } from "vitest";
import type { PartyRow } from "./party-types";
import { whoseRows } from "./whose-rows";

it("two rows are one person only by the same contact or the same ID number, whatever their names, and no row is lost", () => {
  const row = fc.record({ source: fc.constantFrom("officers" as const, "shareholders" as const), name: fc.constantFrom("ZZ Tan", "zz tan"), contactId: fc.constantFrom(null, "c1", "c2"), idNumberHash: fc.constantFrom(null, "x1", "x2") });
  fc.assert(
    fc.property(fc.array(row, { maxLength: 6 }), (all) => {
      const rows = all.map((one, at) => ({ ...one, id: "r" + at, role: "", corporate: false, contactIdNumberHash: one.contactId === "c1" ? "x1" : null }) satisfies PartyRow);
      const known = whoseRows(rows);
      expect(known.map(({ id }) => id)).toEqual(rows.map(({ id }) => id));
      const numbers = (one: (typeof known)[number]) => rows.filter((each) => each.id === one.id || (one.contactId && each.contactId === one.contactId)).flatMap((each) => [each.idNumberHash, each.contactIdNumberHash]).filter(Boolean);
      for (const a of known) for (const b of known) {
        if (a === b || a.person !== b.person) continue;
        expect((a.contactId !== null && a.contactId === b.contactId) || numbers(a).some((one) => numbers(b).includes(one))).toBe(true);
        expect(a.contactId === null || b.contactId === null || a.contactId === b.contactId).toBe(true);
      }
    }),
  );
});
