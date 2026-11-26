import { describe, expect, it } from "vitest";
import { buildOwnerOptions } from "./build-owner-options";

const MEMBERS = [
  { id: "u1", name: "Mei Ling Tan", email: "mei.ling@example.com", roleName: "Owner" },
  { id: "u2", name: "Arjun Nair", email: "arjun@example.com", roleName: "Staff" },
];

describe("buildOwnerOptions", () => {
  it("offers Unassigned and every member, marking the signed-in person", () => {
    expect(buildOwnerOptions(MEMBERS, "u1")).toEqual([
      { value: "", label: "Unassigned" },
      { value: "u1", label: "Mei Ling Tan (you)" },
      { value: "u2", label: "Arjun Nair" },
    ]);
  });
  it("offers only Unassigned when there are no members", () => {
    expect(buildOwnerOptions([], null)).toEqual([{ value: "", label: "Unassigned" }]);
  });
});
