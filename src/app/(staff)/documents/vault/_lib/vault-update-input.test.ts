import { describe, expect, it } from "vitest";
import { vaultUpdateInput } from "./vault-update-input";

function form(entries: [string, string][]): FormData {
  const data = new FormData();
  for (const [key, value] of entries) data.append(key, value);
  return data;
}

describe("vaultUpdateInput", () => {
  it("sends only the fields the form had", () => {
    expect(vaultUpdateInput(form([["category", "ACCOUNTS_PAYABLE"], ["companyId", ""]]), "d1")).toEqual({
      documentId: "d1",
      category: "ACCOUNTS_PAYABLE",
      companyId: null,
    });
  });

  it("sends the contact list for the details form even when none is ticked", () => {
    expect(vaultUpdateInput(form([["name", "a.pdf"], ["contactIdsShown", "1"]]), "d1")).toEqual({ documentId: "d1", name: "a.pdf", contactIds: [] });
  });
});
