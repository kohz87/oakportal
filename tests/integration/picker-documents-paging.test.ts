import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { loadPickerDocumentsPage } from "@/app/(staff)/documents/esigning/new/_data/load-picker-documents-page";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Generous limit: the seeded lists are small, but the database round trips are not free.
const TIMEOUT = 120_000;
const workspaces: string[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// 23 generated and 23 vault documents for ZZ UX TEST Pte. Ltd. (numbered 01 to 23), and one of each for another company.
describe("the step 1 document pickers, paged on the server", () => {
  it(
    "pages 23 documents of each source ten at a time, with no repeats",
    async () => {
      const ws = await makeWorkspace("picker-paging-a");
      workspaces.push(ws.id);
      const role = await makeRole(ws.id, [["vault", "READ"], ["generation", "READ"]]);
      const user = await makeUser({ name: "ZZ UX TEST Person" });
      await makeMembership(user.id, ws.id, role.id);
      const ctx = personCtx(user.id, ws.id, role.id);
      const company = await db.company.create({ data: { workspaceId: ws.id, uen: "ZZUXTEST0001A", name: "ZZ UX TEST Pte. Ltd." } });
      const other = await db.company.create({ data: { workspaceId: ws.id, uen: "ZZUXTEST0002B", name: "ZZ UX TEST Other Pte. Ltd." } });
      for (let number = 1; number <= 23; number++) {
        const label = String(number).padStart(2, "0");
        const file = await db.storedFile.create({
          data: { workspaceId: ws.id, storageKey: "test/" + randomBytes(6).toString("hex"), name: "x.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: randomBytes(32).toString("hex") },
        });
        await db.document.create({ data: { workspaceId: ws.id, fileId: file.id, documentType: "Other", originalFileName: "x.pdf", fileName: "ZZ UX TEST " + label + ".pdf", companyId: company.id } });
        await db.generatedDocument.create({
          data: { workspaceId: ws.id, title: "ZZ UX TEST " + label, content: "Dear client", createdById: user.id, status: "FINALIZED", companyId: company.id, finalizedAt: new Date("2026-03-01T00:00:00Z") },
        });
      }
      const file = await db.storedFile.create({
        data: { workspaceId: ws.id, storageKey: "test/" + randomBytes(6).toString("hex"), name: "x.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: randomBytes(32).toString("hex") },
      });
      await db.document.create({ data: { workspaceId: ws.id, fileId: file.id, documentType: "Other", originalFileName: "x.pdf", fileName: "ZZ UX TEST Other.pdf", companyId: other.id } });
      await db.generatedDocument.create({
        data: { workspaceId: ws.id, title: "ZZ UX TEST Other", content: "Dear client", createdById: user.id, status: "FINALIZED", companyId: other.id, finalizedAt: new Date("2026-03-01T00:00:00Z") },
      });

      for (const source of ["VAULT", "GENERATED"] as const) {
        const seen = new Set<string>();
        const pages = [];
        for (const page of [1, 2, 3]) {
          const result = await loadPickerDocumentsPage(ctx, { source, companyId: company.id, query: "", page });
          pages.push(result);
          for (const row of result.rows) {
            expect(seen.has(row.id)).toBe(false);
            seen.add(row.id);
          }
        }
        expect(pages[0]).toMatchObject({ total: 23, pageSize: 10, page: 1 });
        expect(pages[0]!.rows).toHaveLength(10);
        expect(pages[2]!.rows).toHaveLength(3);
        expect(seen.size).toBe(23);
      }
    },
    TIMEOUT,
  );

  it(
    "searches on the server and reads the company filter, and answers the last page for a page past the end",
    async () => {
      const ws = await makeWorkspace("picker-paging-b");
      workspaces.push(ws.id);
      const role = await makeRole(ws.id, [["vault", "READ"], ["generation", "READ"]]);
      const user = await makeUser({ name: "ZZ UX TEST Person" });
      await makeMembership(user.id, ws.id, role.id);
      const ctx = personCtx(user.id, ws.id, role.id);
      const company = await db.company.create({ data: { workspaceId: ws.id, uen: "ZZUXTEST0003C", name: "ZZ UX TEST Pte. Ltd." } });
      const other = await db.company.create({ data: { workspaceId: ws.id, uen: "ZZUXTEST0004D", name: "ZZ UX TEST Other Pte. Ltd." } });
      for (let number = 1; number <= 23; number++) {
        const label = String(number).padStart(2, "0");
        await db.generatedDocument.create({
          data: { workspaceId: ws.id, title: "ZZ UX TEST " + label, content: "Dear client", createdById: user.id, status: "FINALIZED", companyId: company.id, finalizedAt: new Date("2026-03-01T00:00:00Z") },
        });
      }
      await db.generatedDocument.create({
        data: { workspaceId: ws.id, title: "ZZ UX TEST Other", content: "Dear client", createdById: user.id, status: "FINALIZED", companyId: other.id, finalizedAt: new Date("2026-03-01T00:00:00Z") },
      });

      for (let number = 1; number <= 23; number++) {
        const label = String(number).padStart(2, "0");
        const file = await db.storedFile.create({
          data: { workspaceId: ws.id, storageKey: "test/" + randomBytes(6).toString("hex"), name: "x.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: randomBytes(32).toString("hex") },
        });
        await db.document.create({ data: { workspaceId: ws.id, fileId: file.id, documentType: "Other", originalFileName: "x.pdf", fileName: "ZZ UX TEST " + label + ".pdf", companyId: company.id } });
      }
      // The vault is searched on the server too, and paged the same way.
      const vaultSearched = await loadPickerDocumentsPage(ctx, { source: "VAULT", companyId: company.id, query: "ZZ UX TEST 2", page: 1 });
      expect(vaultSearched.total).toBe(4);
      expect(vaultSearched.rows.every((row) => row.companyId === company.id)).toBe(true);
      const vaultPast = await loadPickerDocumentsPage(ctx, { source: "VAULT", companyId: company.id, query: "", page: 9 });
      expect(vaultPast).toMatchObject({ page: 3, total: 23 });
      expect(vaultPast.rows).toHaveLength(3);

      const searched = await loadPickerDocumentsPage(ctx, { source: "GENERATED", companyId: company.id, query: "ZZ UX TEST 2", page: 1 });
      expect(searched.total).toBe(4);
      expect(searched.rows.map((row) => row.name).sort()).toEqual(["ZZ UX TEST 20", "ZZ UX TEST 21", "ZZ UX TEST 22", "ZZ UX TEST 23"]);

      const everyone = await loadPickerDocumentsPage(ctx, { source: "GENERATED", companyId: null, query: "", page: 1 });
      expect(everyone.total).toBe(24);
      const filtered = await loadPickerDocumentsPage(ctx, { source: "GENERATED", companyId: company.id, query: "", page: 1 });
      expect(filtered.rows.every((row) => row.companyId === company.id)).toBe(true);

      const past = await loadPickerDocumentsPage(ctx, { source: "GENERATED", companyId: company.id, query: "", page: 9 });
      expect(past.page).toBe(3);
      expect(past.rows).toHaveLength(3);
    },
    TIMEOUT,
  );

  it(
    "refuses a person who may not read the vault or the generated documents",
    async () => {
      const ws = await makeWorkspace("picker-paging-c");
      workspaces.push(ws.id);
      const role = await makeRole(ws.id, []);
      const user = await makeUser({ name: "ZZ UX TEST Person" });
      await makeMembership(user.id, ws.id, role.id);
      const ctx = personCtx(user.id, ws.id, role.id);
      await expect(loadPickerDocumentsPage(ctx, { source: "VAULT", companyId: null, query: "", page: 1 })).rejects.toBeInstanceOf(PermissionError);
      await expect(loadPickerDocumentsPage(ctx, { source: "GENERATED", companyId: null, query: "", page: 1 })).rejects.toBeInstanceOf(PermissionError);
    },
    TIMEOUT,
  );
});
