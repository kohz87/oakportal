import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { anchorBox } from "./anchor-box";
import { anchorKeyAt } from "./anchor-key-at";
import { matchSigners, type AnchorPerson, type AnchorSigner } from "./match-signers";

const person = (key: string, name: string, more: Partial<AnchorPerson> = {}): AnchorPerson => ({ key, name, contactId: null, officerId: null, ...more });
const signer = (id: string, name: string, more: Partial<AnchorSigner> = {}): AnchorSigner => ({ id, name, contactId: null, officerId: null, ...more });

describe("matchSigners", () => {
  it("matches by the record first, whatever the names say, then by the same name", () => {
    const people = [person("a", "ZZ Tan", { contactId: "c1" }), person("b", "ZZ Lim"), person("c", "ZZ Koh", { officerId: "o3" })];
    const signers = [signer("s1", "ZZ Tan Ah Kow", { contactId: "c1" }), signer("s2", " zz  lim "), signer("s3", "K", { officerId: "o3" })];
    expect([...matchSigners(people, signers)]).toEqual([["a", "s1"], ["c", "s3"], ["b", "s2"]]);
  });

  it("does not mix up two people of one name, nor a person with somebody else of that name", () => {
    const twins = [person("a", "ZZ Tan", { contactId: "c1" }), person("b", "ZZ Tan", { contactId: "c2" })];
    expect([...matchSigners(twins, [signer("s1", "ZZ Tan", { contactId: "c2" })])]).toEqual([["b", "s1"]]);
    expect(matchSigners(twins, [signer("s1", "ZZ Tan")]).size).toBe(0);
    expect(matchSigners([twins[0]!], [signer("s1", "ZZ Tan", { contactId: "c9" })]).size).toBe(0);
    expect(matchSigners([person("a", "ZZ Tan", { officerId: "o1" })], [signer("s1", "ZZ Tan", { officerId: "o2" })]).size).toBe(0);
    expect(matchSigners([twins[0]!], [signer("s1", "ZZ Tan"), signer("s2", "ZZ Tan")]).size).toBe(0);
  });

  it("whoever is there: never against a known record, never two people for one signer by name, and in any order", () => {
    const link = fc.constantFrom(null, "1", "2", "3");
    const one = fc.record({ name: fc.constantFrom("ZZ Tan", "zz tan", "ZZ Lim", ""), contactId: link, officerId: link });
    fc.assert(
      fc.property(fc.array(one, { maxLength: 6 }), fc.array(one, { maxLength: 6 }), (a, b) => {
        const people = a.map((row, index) => ({ ...row, key: "p" + index }));
        const signers = b.map((row, index) => ({ ...row, id: "s" + index }));
        const matches = matchSigners(people, signers);
        const byName = [...matches].filter(([key, id]) => {
          const [p, s] = [people.find((row) => row.key === key)!, signers.find((row) => row.id === id)!];
          const linked = (p.contactId !== null && p.contactId === s.contactId) || (p.officerId !== null && p.officerId === s.officerId);
          if (!linked) {
            expect(p.name.toLowerCase()).toBe(s.name.toLowerCase());
            expect(p.contactId === null || s.contactId === null).toBe(true);
            expect(p.officerId === null || s.officerId === null).toBe(true);
          }
          return !linked;
        });
        for (const [, id] of byName) expect([...matches.values()].filter((other) => other === id)).toHaveLength(1);
        expect(new Map([...matchSigners([...people].reverse(), [...signers].reverse())].sort())).toEqual(new Map([...matches].sort()));
      }),
    );
  });
});

describe("anchorKeyAt", () => {
  const anchor: SignAnchor = { key: "s|p|1|signature", field: "signature", role: "Director", person: null, page: 2, x: 0.1, y: 0.2, width: 0.3, height: 0.05 };
  it("knows the box that stands on a line, and lets go of one that was moved or made another kind", () => {
    const box = anchorBox(anchor);
    expect(anchorKeyAt([anchor], box)).toBe(anchor.key);
    expect(anchorKeyAt([anchor], { ...box, yPercent: 0.21 })).toBeNull();
    expect(anchorKeyAt([anchor], { ...box, pageNumber: 1 })).toBeNull();
    expect(anchorKeyAt([anchor], { ...box, type: "INITIALS" })).toBeNull();
  });
});
