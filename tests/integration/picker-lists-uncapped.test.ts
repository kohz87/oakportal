import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { loadPickerDocumentsPage } from "@/app/(staff)/documents/esigning/new/_data/load-picker-documents-page";
import { loadDocumentPickers } from "@/app/(staff)/documents/esigning/new/_data/load-document-pickers";
import { listCompanyOptions as listCoaCompanyOptions } from "@/server/coa/list-company-options";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "READ"][] = [["companies", "READ"], ["coa", "READ"], ["vault", "READ"], ["generation", "READ"]];

async function fillerCompanies(workspaceId: string, count: number) {
  await db.company.createMany({
    data: Array.from({ length: count }, (_, i) => ({ workspaceId, uen: "2022" + String(i).padStart(5, "0") + "B", name: "Aaron Filler " + String(i).padStart(3, "0") })),
  });
}

describe("company pickers no longer list a whole workspace", () => {
  it("the chart of accounts starts with a short list, not 500 companies, and keeps a chosen company", async () => {
    const user = await makeVaultUser("coa-pick", GRANTS as never);
    await fillerCompanies(user.workspaceId, 60);
    const first = await listCoaCompanyOptions(user.ctx);
    expect(first.length).toBeLessThanOrEqual(20);
    expect(first.some((row) => row.id === user.company.id)).toBe(false);
    const withChosen = await listCoaCompanyOptions(user.ctx, [user.company.id]);
    expect(withChosen[0]).toEqual({ id: user.company.id, name: "Kopi Lane Holdings Pte. Ltd." });
  });

  it("the e-signing company list is a short start and a generated document still finds its company", async () => {
    const user = await makeVaultUser("esign-pick", GRANTS as never);
    await fillerCompanies(user.workspaceId, 60);
    await db.generatedDocument.create({
      data: { workspaceId: user.workspaceId, title: "Engagement letter", content: "Dear client", companyId: user.company.id, createdById: user.userId },
    });
    const pickers = await loadDocumentPickers(user.ctx);
    expect(pickers.companies.length).toBeLessThanOrEqual(20);
    const listed = await loadPickerDocumentsPage(user.ctx, { source: "GENERATED", companyId: null, query: "", page: 1 });
    const generated = listed.rows.find((row) => row.name === "Engagement letter");
    expect(generated?.companyId).toBe(user.company.id);
  });
});
