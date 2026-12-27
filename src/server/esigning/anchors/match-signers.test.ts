import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { anchorBox } from "./anchor-box";
import { anchorKeyAt } from "./anchor-key-at";
import { matchSigners, type AnchorPerson, type AnchorSigner } from "./match-signers";

const person = (key: string, more: Partial<AnchorPerson> = {}): AnchorPerson => ({ key, name: "ZZ Tan", contactId: null, numberKey: null, officerId: null, ...more });
const signer = (id: string, more: Partial<AnchorSigner> = {}): AnchorSigner => ({ id, name: "ZZ Tan", contactId: null, numberKey: null, officerId: null, ...more });

describe("matchSigners", () => {
  it("goes by the post, the contact, the ID number and the key that was noted", () => {
    const people = [person("a", { contactId: "c1" }), person("b", { numberKey: "h2" }), person("c", { officerId: "o3" }), person("other:1")];
    const signers = [signer("s1", { contactId: "c1" }), signer("s2", { contactId: "c2", contactNumberKey: "h2" }), signer("s3", { officerId: "o3" }), signer("s4", { keys: ["other:1"] })];
    expect([...matchSigners(people, signers)]).toEqual([["a", "s1"], ["b", "s2"], ["c", "s3"], ["other:1", "s4"]]);
  });

  // Regression (M1b): a block of somebody recorded by name went to the only signer of that name, and got that one's email.
  it("leaves whoever has nothing in common but the name, and two that fit, to a person", () => {
    const people = [{ ...person("a"), name: "ZZ Tan" }, { ...person("b", { contactId: "c1" }), name: "ZZ Tan" }];
    expect(matchSigners(people, [{ ...signer("s1"), name: "ZZ Tan" } as AnchorSigner]).size).toBe(0);
    expect(matchSigners([people[1]!], [signer("s1", { contactId: "c1" }), signer("s2", { contactId: "c1" })]).size).toBe(0);
  });

  it("whoever is there: only on the same key, post, contact or ID number, and in any order", () => {
    const link = fc.constantFrom(null, "1", "2", "3");
    const one = fc.record({ name: fc.constantFrom("ZZ Tan", "zz tan"), contactId: link, officerId: link, numberKey: link });
    fc.assert(
      fc.property(fc.array(one, { maxLength: 6 }), fc.array(fc.record({ row: one, keys: fc.subarray(["p0", "p1", "p2"]) }), { maxLength: 6 }), (a, b) => {
        const people = a.map((row, index) => ({ ...row, key: "p" + index }));
        const signers = b.map(({ row, keys }, index) => ({ ...row, keys, id: "s" + index }));
        const matches = matchSigners(people, signers);
        for (const [key, id] of matches) {
          const [p, s] = [people.find((row) => row.key === key)!, signers.find((row) => row.id === id)!];
          const linked = (["contactId", "officerId", "numberKey"] as const).some((by) => p[by] !== null && p[by] === s[by]);
          expect(linked || s.keys.includes(key)).toBe(true);
        }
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
