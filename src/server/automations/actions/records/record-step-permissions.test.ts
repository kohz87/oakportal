import { describe, expect, it } from "vitest";
import { recordStepPermissions } from "./record-step-permissions";

const keys = (actionType: "UPDATE_RECORDS_FROM_RESPONSE" | "PROPOSE_COMPANY_UPDATE", config: Record<string, unknown>) =>
  recordStepPermissions(actionType, config).map((permission) => permission.resource + ":" + permission.action);

describe("recordStepPermissions", () => {
  it("needs intake approval and reads when auto-apply is off", () => {
    expect(keys("UPDATE_RECORDS_FROM_RESPONSE", { autoApply: "off" })).toEqual([
      "intake:approve",
      "contacts:read",
      "companies:read",
    ]);
    expect(keys("PROPOSE_COMPANY_UPDATE", {})).toEqual(["intake:approve", "companies:read"]);
  });

  it("adds the contact and company change permissions when auto-apply fills blank fields", () => {
    expect(keys("UPDATE_RECORDS_FROM_RESPONSE", { autoApply: "fill_blank" })).toEqual([
      "intake:approve",
      "contacts:read",
      "companies:read",
      "contacts:update",
      "companies:update",
    ]);
    expect(keys("PROPOSE_COMPANY_UPDATE", { autoApply: "fill_blank" })).toEqual([
      "intake:approve",
      "companies:read",
      "companies:update",
    ]);
  });

  it("needs forms read only when a document or task step reads the response", () => {
    const list = (actionType: "PREPARE_DOCUMENT" | "START_TASK", config: Record<string, unknown>) =>
      recordStepPermissions(actionType, config).map((permission) => permission.resource + ":" + permission.action);
    expect(list("PREPARE_DOCUMENT", { values: { a: "const:x", b: "today" } })).not.toContain("forms:read");
    expect(list("PREPARE_DOCUMENT", { values: { a: "answer:name" } })).toContain("forms:read");
    expect(list("START_TASK", { titleTemplate: "{{company.name}}" })).toEqual(["tasks:create", "companies:read"]);
    expect(list("START_TASK", { titleTemplate: "{{ answer.name }}" })).toContain("forms:read");
    expect(list("START_TASK", { titleTemplate: "{{form.title}}" })).toContain("forms:read");
  });
});
