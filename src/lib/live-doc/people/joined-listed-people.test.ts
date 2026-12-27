import { describe, expect, it } from "vitest";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { joinedListedPeople } from "./joined-listed-people";

const person = (key: string, idKey: string | null, name: string, more: Record<string, string> = {}): LivePerson => ({ key, idKey, fields: Object.fromEntries(Object.entries({ name, ...more }).map(([field, value]) => [field, { value, source: "company" as const }])) });

describe("joinedListedPeople", () => {
  // Counterexample found: whoever joined with the name of somebody in the document was not told.
  it("names who joined though somebody there has the name, by whose record each row is", () => {
    const now = [person("p1", "officer:o1", "ZZ Tan"), person("p2", "officer:o2", "ZZ Tan")];
    expect(joinedListedPeople([now[0]!], now)).toEqual([now[1]]);
    expect(joinedListedPeople(now, [...now].reverse())).toEqual([]);
  });

  it("pairs a row that does not say whose it is with one other only", () => {
    const old = person("p1", null, "ZZ Pte. Ltd.");
    expect(joinedListedPeople([old], [person("p1", null, "ZZ PTE. LTD.")])).toEqual([]);
    const two = [person("p1", "officer:o1", "ZZ Tan"), person("p2", "officer:o2", "ZZ Tan")];
    expect(joinedListedPeople([person("p1", null, "ZZ Tan")], two)).toEqual([two[1]]);
  });
});
