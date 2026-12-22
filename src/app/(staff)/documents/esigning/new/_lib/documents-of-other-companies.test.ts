import { describe, expect, it } from "vitest";
import { documentsOfOtherCompanies } from "./documents-of-other-companies";
import type { WizardDocument } from "./wizard-types";

const COMPANY_A = "co-a";
const COMPANY_B = "co-b";

function doc(name: string, companyId: string | null): WizardDocument {
  return {
    envelopeDocumentId: "ed-" + name,
    name,
    pageCount: 1, hash: "zz",
    sourceLabel: "Vault",
    sourceId: null,
    visibility: "EVERYONE",
    companyId,
  };
}
const names = (list: WizardDocument[]) => list.map((d) => d.name);

describe("documentsOfOtherCompanies", () => {
  it("never lists uploads or SharePoint copies, which have no company", () => {
    const list = [doc("Upload.pdf", null), doc("Vault A.pdf", COMPANY_A)];
    expect(names(documentsOfOtherCompanies(list, COMPANY_B))).toEqual(["Vault A.pdf"]);
  });

  it("does not list a document of the same company", () => {
    const list = [doc("Vault A.pdf", COMPANY_A), doc("Vault B.pdf", COMPANY_B)];
    expect(names(documentsOfOtherCompanies(list, COMPANY_A))).toEqual(["Vault B.pdf"]);
  });

  it("lists a document of another company", () => {
    const list = [doc("Vault B.pdf", COMPANY_B)];
    expect(names(documentsOfOtherCompanies(list, COMPANY_A))).toEqual(["Vault B.pdf"]);
  });

  it("lists every company document when the target is no company", () => {
    const list = [doc("Upload.pdf", null), doc("Vault A.pdf", COMPANY_A), doc("Vault B.pdf", COMPANY_B)];
    expect(names(documentsOfOtherCompanies(list, null))).toEqual(["Vault A.pdf", "Vault B.pdf"]);
  });
});
