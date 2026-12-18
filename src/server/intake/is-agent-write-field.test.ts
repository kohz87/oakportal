import { describe, expect, it } from "vitest";
import { isAgentWriteField } from "./is-agent-write-field";

describe("isAgentWriteField", () => {
  it("treats a newCompany field as an agent write by default", () => {
    expect(isAgentWriteField("newCompany.name")).toBe(true);
    expect(isAgentWriteField("newCompany.name", false)).toBe(true);
  });
  it("does not treat a newCompany field from a BizFile as an agent write", () => {
    expect(isAgentWriteField("newCompany.name", true)).toBe(false);
  });
  it("keeps the other agent prefixes as agent writes even from a BizFile", () => {
    expect(isAgentWriteField("task.status", true)).toBe(true);
    expect(isAgentWriteField("officer.role", true)).toBe(true);
    expect(isAgentWriteField("delete.company", true)).toBe(true);
  });
  it("never treats company or contact fields as agent writes", () => {
    expect(isAgentWriteField("company.name")).toBe(false);
    expect(isAgentWriteField("contact.fullName")).toBe(false);
  });
});
