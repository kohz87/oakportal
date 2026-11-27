import { describe, expect, it } from "vitest";
import { DocumentCategory } from "@/generated/prisma/enums";
import { countVaultFolders } from "./count-vault-folders";
import { CATEGORY_FOLDER, VAULT_FOLDERS } from "./vault-folder-map";
import { vaultFolderOf } from "./vault-folder-of";

describe("vaultFolderOf", () => {
  it("maps every category onto one of the seven folders or Other", () => {
    for (const category of Object.values(DocumentCategory)) {
      const folder = CATEGORY_FOLDER[category];
      expect([...VAULT_FOLDERS, "Other"]).toContain(folder);
      expect(vaultFolderOf({ category, documentType: "Document" })).toBe(folder);
    }
  });

  it("files payroll with tax compliance and receivables with treasury", () => {
    expect(vaultFolderOf({ category: "PAYROLL", documentType: "Payslip" })).toBe("Tax compliance");
    expect(vaultFolderOf({ category: "ACCOUNTS_RECEIVABLE", documentType: "Sales invoice" })).toBe("Treasury");
  });

  it("puts e-signed documents in Signed and screening documents in Screening, whatever the category", () => {
    expect(vaultFolderOf({ category: "CONTRACTS", documentType: "E-signed document" })).toBe("Signed");
    expect(vaultFolderOf({ category: null, documentType: "Signing certificate" })).toBe("Signed");
    expect(vaultFolderOf({ category: "CORPORATE_SECRETARIAL", documentType: "Director KYC screening" })).toBe("Screening");
  });

  it("puts a document with no category in Other", () => {
    expect(vaultFolderOf({ category: null, documentType: "Document" })).toBe("Other");
  });
});

describe("countVaultFolders", () => {
  it("lists the seven folders in order with counts, and Other only when used", () => {
    const rows = countVaultFolders([
      { category: "TREASURY", documentType: "Bank statement" },
      { category: "TREASURY", documentType: "Bank statement" },
      { category: "CONTRACTS", documentType: "E-signed document" },
    ]);
    expect(rows.map((row) => row.folder)).toEqual([...VAULT_FOLDERS]);
    expect(rows.find((row) => row.folder === "Treasury")?.count).toBe(2);
    expect(rows.find((row) => row.folder === "Signed")?.count).toBe(1);
    expect(rows.find((row) => row.folder === "Contracts")?.count).toBe(0);
    const withOther = countVaultFolders([{ category: "OTHER", documentType: "Note" }]);
    expect(withOther.at(-1)).toEqual({ folder: "Other", count: 1 });
  });
});
