import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { doubledPeople } from "./doubled-people";

const person = (key: string, email = "", other?: string): LivePerson => ({ key, idKey: null, fields: { name: { value: "ZZ " + key, source: "company" }, email: { value: email, source: "person" } }, ...(other ? { other } : {}) });
// Two posts and the contact of one person have one record.
const personOf = (key: string) => (["officer:a", "officer:b"].includes(key) ? "contact:t" : key);
const pairs = (...people: LivePerson[]) => doubledPeople(people, personOf).map(([one, other]) => [one.key, other.key]);

describe("somebody who stands twice in a list", () => {
  it("is found by their record under another key, or typed with the same email; two of the records may share an email", () => {
    expect(pairs(person("officer:a"), person("contact:t"))).toEqual([["officer:a", "contact:t"]]);
    expect(pairs(person("officer:c", "zz@example.com"), person("new:1", " ZZ@Example.com "))).toEqual([["officer:c", "new:1"]]);
    expect(pairs(person("new:1"), person("new:2"))).toEqual([]);
    expect(pairs(person("officer:c", "zz@example.com"), person("officer:d", "zz@example.com"))).toEqual([]);
    // Two holdings of one shareholder are one entry, and whoever is typed in another's place is nobody of the records.
    expect(pairs(person("shareholder:s"), person("shareholder:s#2"))).toEqual([]);
    expect(pairs(person("officer:a", "", "zz1"), person("contact:t"))).toEqual([]);
  });

  it("is found whichever stands first, and never where everybody is somebody else", () => {
    const anybody = fc.record({ key: fc.constantFrom("officer:a", "officer:b", "contact:t", "officer:c", "new:1", "new:2"), email: fc.constantFrom("", "zz@example.com", "yy@example.com") });
    fc.assert(fc.property(fc.uniqueArray(anybody, { selector: ({ key }) => key }), (list) => {
      const people = list.map(({ key, email }) => person(key, email));
      const sorted = (found: string[][]) => found.map((pair) => pair.toSorted().join()).sort();
      expect(sorted(pairs(...people))).toEqual(sorted(pairs(...people.toReversed())));
      const who = people.map(({ key }) => personOf(key));
      const isDistinct = new Set(who).size === who.length && !list.some((one, at) => one.email && list.some((other, i) => i !== at && other.email === one.email && (one.key.startsWith("new:") || other.key.startsWith("new:"))));
      expect(pairs(...people).length === 0).toBe(isDistinct);
    }));
  });
});
