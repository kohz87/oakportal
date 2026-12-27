import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { addedPick } from "./added-pick";
import { partOldPicks } from "./part-old-picks";
import type { PartyRow } from "./party-types";

const row = (source: "officers" | "shareholders", id: string, name: string, more: Partial<PartyRow> = {}) => ({ id, source, name, role: source === "officers" ? "DIRECTOR" : "", contactId: null, idNumberHash: null, ...more }) as unknown as PartyRow;

describe("partOldPicks", () => {
  // The key of the director stood for their shares too, which were only typed with the name.
  it("gives each list the records the old key stood for there, in its place, with what was answered", () => {
    const rows = [row("officers", "o1", "ZZ Tan"), row("shareholders", "h1", "ZZ TAN "), row("shareholders", "h2", "ZZ Tan"), row("shareholders", "h9", "ZZ Lim")];
    const now = partOldPicks(rows, {
      people: { "repeat.directors": ["officer:o1"], "repeat.shareholders": ["shareholder:h9", "officer:o1"], "repeat.contacts": [addedPick("officer:o1")] },
      personAnswers: { "repeat.shareholders": { "officer:o1": { shares: "5" } } },
    });
    expect(now.people).toEqual({ "repeat.directors": ["officer:o1"], "repeat.shareholders": ["shareholder:h9", "shareholder:h1", "shareholder:h2"], "repeat.contacts": [addedPick("officer:o1")] });
    expect(now.personAnswers["repeat.shareholders"]).toMatchObject({ "shareholder:h1": { shares: "5" }, "shareholder:h2": { shares: "5" } });
  });

  it("whatever the names: a pick of somebody with a contact or a number stays, and never comes to stand for another", () => {
    const record = fc.record({ source: fc.constantFrom("officers" as const, "shareholders" as const), name: fc.constantFrom("ZZ Tan", "zz tan", "ZZ Lim"), contactId: fc.constantFrom(null, null, "c1"), idNumberHash: fc.constantFrom(null, null, "x1") });
    fc.assert(
      fc.property(fc.array(record, { maxLength: 5 }), fc.constantFrom("repeat.shareholders", "repeat.directors", "repeat.contacts"), (all, tag) => {
        const rows = all.map(({ source, name, ...more }, at) => row(source, "r" + at, name, more));
        const keyOf = (one: PartyRow) => (one.source === "officers" ? "officer:" : "shareholder:") + one.id;
        for (const one of rows) {
          const now = partOldPicks(rows, { people: { [tag]: [keyOf(one)] }, personAnswers: {} }).people[tag]!;
          if (one.contactId || one.idNumberHash) expect(now).toEqual([keyOf(one)]);
          for (const key of now) {
            const other = rows.find((each) => keyOf(each) === key)!;
            if (key !== keyOf(one)) expect([other.contactId, other.idNumberHash, other.name.toLowerCase()]).toEqual([null, null, one.name.toLowerCase()]);
          }
          expect(new Set(now).size).toBe(now.length);
        }
      }),
    );
  });
});
