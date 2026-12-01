import { describe, expect, it } from "vitest";
import { formatAgentWriteValue } from "./format-agent-write-value";
import { formatIntakeFieldValue } from "./format-intake-field-value";
import { formatIntakeValue, NOT_ON_FILE } from "./format-intake-value";
import { isAgentWriteField } from "./is-agent-write-field";

describe("agent change values", () => {
  it("names the contacts of a merge instead of showing Not on file", () => {
    const value = { masterContactId: "a", masterName: "Mei Ling Tan", sourceContactIds: ["b", "c"], sourceNames: ["Mei Lin Tan", "M. L. Tan"] };
    expect(formatIntakeValue(value)).toBe("Mei Lin Tan, M. L. Tan into Mei Ling Tan");
    expect(formatIntakeValue(value)).not.toBe(NOT_ON_FILE);
  });

  it("shows the owner by name, or No owner", () => {
    expect(formatIntakeValue({ ownerId: "u1", name: "Daniel Ong" })).toBe("Daniel Ong");
    expect(formatIntakeValue({ ownerId: null, name: "No owner" })).toBe("No owner");
  });

  it("returns null for other objects", () => {
    expect(formatAgentWriteValue({ block: "1" })).toBeNull();
    expect(formatAgentWriteValue(null)).toBeNull();
  });

  it("reads single-word statuses of agent fields as words", () => {
    expect(formatIntakeFieldValue("deadline.status", "COMPLETED")).toBe("Completed");
    expect(formatIntakeFieldValue("task.status", "IN_PROGRESS")).toBe("In progress");
    expect(formatIntakeFieldValue("company.name", "HL")).toBe("HL");
  });

  it("marks only agent write fields", () => {
    for (const key of ["task.status", "task.owner", "task.failureReason", "task.cancelReason", "merge.contacts", "officer.role", "deadline.status", "vault.request.items", "vault.request.recipients", "vault.request.message", "vault.request.dueDate"]) {
      expect(isAgentWriteField(key)).toBe(true);
    }
    for (const key of ["company.name", "contact.fullName", "vault.document.name"]) expect(isAgentWriteField(key)).toBe(false);
  });
});
