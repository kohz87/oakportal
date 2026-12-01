import { describe, expect, it } from "vitest";
import { groupContactLinks } from "./group-contact-links";

const contact = { id: "c1", fullName: "Mei Ling Tan", contactType: "INDIVIDUAL" };
const link = (id: string, relationship: string, extra = {}) => ({ id, relationship, isPrimary: false, isPoc: false, contact, email: "m@example.com", phone: null, ...extra });

describe("groupContactLinks", () => {
  it("lists a person with two roles once", () => {
    const rows = groupContactLinks([link("l1", "DIRECTOR"), link("l2", "Shareholder", { isPrimary: true })]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.roles.map((role) => role.relationship)).toEqual(["DIRECTOR", "Shareholder"]);
    expect(rows[0]!.roles[1]!.isPrimary).toBe(true);
    expect(rows[0]!.email).toBe("m@example.com");
  });
  it("keeps different people apart and names a removed contact", () => {
    const rows = groupContactLinks([link("l1", "Agent"), { ...link("l2", "Agent"), contact: null }]);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({ name: "Contact removed", contactId: null, key: "l2" });
  });
});
