import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { countVaultFolders } from "@/server/vault/count-vault-folders";
import { folderMatchOf } from "@/server/vault/folder-match-of";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { loadVaultFolderGroups } from "@/server/vault/load-vault-folder-groups";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeStageWorkspace } from "./helpers/make-stage-workspace";
import type { StageWorkspace } from "./helpers/stage-workspace-type";

let env: StageWorkspace;
let otherCompanyId: string;

beforeAll(async () => {
  env = await makeStageWorkspace("vault-folder-counts");
  const file = await db.storedFile.create({
    data: { workspaceId: env.ws.id, storageKey: "test/" + randomBytes(6).toString("hex"), name: "statement.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: "0".repeat(64) },
  });
  const other = await db.company.create({ data: { workspaceId: env.ws.id, uen: "201912345M", name: "Harbourline Logistics Pte. Ltd." } });
  otherCompanyId = other.id;
  const doc = (category: "TREASURY" | "CONTRACTS", documentType: string, companyId: string, n: number) =>
    Array.from({ length: n }, (_, i) => ({
      workspaceId: env.ws.id, companyId, fileId: file.id, documentType, category, fileName: documentType + " " + i + ".pdf", originalFileName: documentType + " " + i + ".pdf",
    }));
  await db.document.createMany({
    data: [
      ...doc("TREASURY", "Bank statement", env.company.id, 520),
      ...doc("CONTRACTS", "Lease", env.company.id, 3),
      ...doc("CONTRACTS", "E-signed document", env.company.id, 2),
      ...doc("TREASURY", "Bank statement", other.id, 4),
    ],
  });
});

afterAll(async () => {
  await deleteTestWorkspace(db, env.ws.id);
});

describe("vault folder counts", () => {
  it("counts every document of the client in one grouped query, past 500", async () => {
    const groups = await loadVaultFolderGroups(env.ctx, env.company.id);
    const folders = countVaultFolders(groups);
    expect(folders.find((entry) => entry.folder === "Treasury")?.count).toBe(520);
    expect(folders.find((entry) => entry.folder === "Contracts")?.count).toBe(3);
    expect(folders.find((entry) => entry.folder === "Signed")?.count).toBe(2);
    // Another client's documents are not counted.
    expect(countVaultFolders(await loadVaultFolderGroups(env.ctx, otherCompanyId)).find((entry) => entry.folder === "Treasury")?.count).toBe(4);
  });

  it("lists the documents of one folder, with their true total", async () => {
    const groups = await loadVaultFolderGroups(env.ctx, env.company.id);
    const match = folderMatchOf(groups, "Treasury").map((entry) => ({ category: entry.category as "TREASURY", documentType: entry.documentType }));
    const list = await listVaultDocuments(env.ctx, { companyId: env.company.id, folderMatch: match, limit: 50 });
    expect(list.total).toBe(520);
    expect(list.rows).toHaveLength(50);
    expect(list.rows.every((row) => row.documentType === "Bank statement")).toBe(true);
  });
});
