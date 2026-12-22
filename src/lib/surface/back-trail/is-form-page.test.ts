import { describe, expect, it } from "vitest";
import { isFormPage } from "./is-form-page";

describe("isFormPage", () => {
  it("marks the new, edit, upload, bizfile, generate, builder and import pages", () => {
    for (const path of [
      "/companies/new",
      "/companies/[id]/edit",
      "/companies/bizfile",
      "/contacts/new",
      "/contacts/[id]/edit",
      "/documents/esigning/new",
      "/documents/vault/upload",
      "/documents/generate",
      "/documents/generated/[id]/edit",
      "/documents/forms/[id]/builder",
      "/money/agreements/new",
      "/setup/backup/import",
    ]) {
      expect(isFormPage(path), path).toBe(true);
    }
  });

  it("does not mark the record and list pages", () => {
    for (const path of ["/companies", "/companies/[id]", "/companies/[id]/audit", "/documents/forms/[id]", "/setup/users", "/documents/esigning"]) {
      expect(isFormPage(path), path).toBe(false);
    }
  });

  it("ignores a trailing slash and a query", () => {
    expect(isFormPage("/companies/new/")).toBe(true);
    expect(isFormPage("/companies/new?from=list")).toBe(true);
    expect(isFormPage("/companies/[id]?tab=edit")).toBe(false);
  });
});
