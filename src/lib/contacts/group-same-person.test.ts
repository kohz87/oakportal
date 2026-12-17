import { describe, expect, it } from "vitest";
import { groupSamePerson, type PersonRecord } from "./group-same-person";

type Row = PersonRecord & { id: string };
const row = (id: string, name: string, contactId: string | null = null, idNumberHash: string | null = null): Row => ({ id, name, contactId, idNumberHash });
const ids = (groups: Row[][]) => groups.map((group) => group.map((record) => record.id));

describe("groupSamePerson", () => {
  it("groups records with the same contact, whatever their names", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Ann", "c1"), row("b", "ZZ UX TEST Ann Lee", "c1")]))).toEqual([["a", "b"]]);
  });

  it("joins an ID-only record to the contact record with the same ID number", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Ben", "c1", "h1"), row("b", "ZZ UX TEST Ben", null, "h1")]))).toEqual([["a", "b"]]);
  });

  it("keeps two contacts apart even when they share an ID number", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Cy", "c1", "h1"), row("b", "ZZ UX TEST Cy", "c2", "h1")]))).toEqual([["a"], ["b"]]);
  });

  it("groups records with the same ID number and different names, with no contacts", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Di", null, "h2"), row("b", "ZZ UX TEST Dee", null, "h2")]))).toEqual([["a", "b"]]);
  });

  it("keeps records with the same name and different ID numbers apart", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Ed", null, "h3"), row("b", "ZZ UX TEST Ed", null, "h4")]))).toEqual([["a"], ["b"]]);
  });

  it("groups records with neither a contact nor an ID number by name, ignoring case", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Fay"), row("b", "zz ux  test fay")]))).toEqual([["a", "b"]]);
  });

  it("joins a record with neither to the contact record of the same name", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Gus"), row("b", "zz ux test  gus", "c1")]))).toEqual([["a", "b"]]);
  });

  it("joins neither when two contacts share the name", () => {
    expect(ids(groupSamePerson([row("a", "ZZ UX TEST Jo", "c1"), row("b", "ZZ UX TEST Jo", "c2"), row("c", "ZZ UX TEST Jo")]))).toEqual([["a"], ["b"], ["c"]]);
  });

  it("never groups blank names", () => {
    expect(ids(groupSamePerson([row("a", "  "), row("b", "")]))).toEqual([["a"], ["b"]]);
  });

  it("keeps input order inside groups and orders groups by their first record", () => {
    const groups = groupSamePerson([row("a", "ZZ UX TEST Hal", null, "h5"), row("b", "ZZ UX TEST Ivy", "c2"), row("c", "ZZ UX TEST Hal", "c3"), row("d", "ZZ UX TEST Ivy", null, "h6"), row("e", "ZZ UX TEST Hal", null, "h5")]);
    expect(ids(groups)).toEqual([["a", "e"], ["b"], ["c"], ["d"]]);
  });
});
