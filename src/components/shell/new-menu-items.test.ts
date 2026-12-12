import { describe, expect, it } from "vitest";
import { newMenuItems } from "./new-menu-items";

describe("newMenuItems", () => {
  it("points each New menu entry at its real create or upload page", () => {
    expect(Object.fromEntries(newMenuItems().map((item) => [item.label, item.href]))).toEqual({
      "Add a company": "/companies/new",
      "Add a contact": "/contacts/new",
      "Start a task": "/tasks",
      "Generate a document": "/documents/generate",
      "Prepare an e-sign envelope": "/documents/esigning/new",
      "Start a service agreement": "/money/agreements/new",
      "Upload to the vault": "/documents/vault/upload",
      "Upload a BizFile": "/companies/bizfile",
    });
  });

  it("leaves no route placeholder in any href", () => {
    for (const item of newMenuItems()) expect(item.href).not.toContain("[");
  });

  it("needs vault and intake rights to upload a BizFile", () => {
    const bizfile = newMenuItems().find((item) => item.label === "Upload a BizFile");
    expect(bizfile?.needs).toEqual([
      ["vault", "create"],
      ["vault", "update"],
      ["intake", "create"],
    ]);
  });
});
