import { describe, expect, it } from "vitest";
import { serviceOwnerOptions } from "./service-owner-options";

const members = [
  { id: "u1", name: "Mei Ling Tan", email: "mei@example.com", roleName: "Admin" },
  { id: "u2", name: "Arun Nair", email: "arun@example.com", roleName: "Staff" },
];

describe("service owner options", () => {
  it("starts with No owner, then every member, marking the signed-in person", () => {
    expect(serviceOwnerOptions(members, "u2")).toEqual([
      { value: "", label: "No owner" },
      { value: "u1", label: "Mei Ling Tan" },
      { value: "u2", label: "Arun Nair (you)" },
    ]);
  });
});
