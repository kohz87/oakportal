import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { ACRA_SYNC_GRANTS } from "@/server/acra/sync/acra-sync-config";
import { updateCompaniesFromAcra } from "@/server/acra/sync/update-companies-from-acra";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeWorkspace } from "./helpers/make-workspace";

// The deadline reconcile is not under test here.
vi.mock("@/server/client-services/trigger-deadline-reconcile", () => ({ triggerDeadlineReconcile: async () => undefined }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("updateCompaniesFromAcra: the company row is locked before its dates are read", () => {
  // Regression: "before" was read without a lock, so an earlier date a person was saving at that moment was missing from the audit entry.
  it("records the date a person saved first as the 'before' of the entry", async () => {
    const ws = await makeWorkspace("acra-company-lock");
    workspaces.push(ws.id);
    const ctx = makeSystemCtx(ws.id, "ACRA sync", ACRA_SYNC_GRANTS);
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "2020000001A", name: "ZZ UX TEST ONE PTE. LTD." } });
    await db.acraEntity.create({
      data: { workspaceId: ws.id, uen: "2020000001A", entityName: "ZZ UX TEST ONE", entityStatus: "Live Company", entityType: "Local Company", dataAsOf: "2026-12-01", accountDueDate: "2027-12-31", annualReturnDate: "2026-06-30" },
    });

    // A person's save of an earlier date is still open (it holds the row) when the sync's update reaches the company.
    let finishSave!: () => void;
    const saveMayFinish = new Promise<void>((resolve) => (finishSave = resolve));
    let saved!: () => void;
    const saveHoldsRow = new Promise<void>((resolve) => (saved = resolve));
    const person = db.$transaction(async (tx) => {
      await tx.company.update({ where: { id: company.id }, data: { lastArFiledDate: new Date("2026-01-15T00:00:00.000Z") } });
      saved();
      await saveMayFinish;
    });
    await saveHoldsRow;

    let finished = false;
    const sync = updateCompaniesFromAcra(ctx).then((count) => {
      finished = true;
      return count;
    });
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(finished).toBe(false);
    finishSave();
    await person;
    expect(await sync).toBe(1);

    const after = await db.company.findUniqueOrThrow({ where: { id: company.id } });
    expect(after.lastArFiledDate?.toISOString()).toBe("2026-06-30T00:00:00.000Z");
    const audit = await db.auditLog.findMany({ where: { workspaceId: ws.id, action: "COMPANY_UPDATED", resourceId: company.id } });
    expect(audit).toHaveLength(1);
    expect(audit[0]!.before).toEqual({ lastArFiledDate: "2026-01-15T00:00:00.000Z", accountsDueDate: null });
    expect(audit[0]!.after).toEqual({ lastArFiledDate: "2026-06-30T00:00:00.000Z", accountsDueDate: "2027-12-31T00:00:00.000Z" });
  }, 60_000);

  it("leaves a company that was deleted meanwhile alone", async () => {
    const ws = await makeWorkspace("acra-company-lock-deleted");
    workspaces.push(ws.id);
    const ctx = makeSystemCtx(ws.id, "ACRA sync", ACRA_SYNC_GRANTS);
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "2020000001A", name: "ZZ UX TEST ONE PTE. LTD." } });
    await db.acraEntity.create({
      data: { workspaceId: ws.id, uen: "2020000001A", entityName: "ZZ UX TEST ONE", entityStatus: "Live Company", entityType: "Local Company", dataAsOf: "2026-12-01", accountDueDate: "2027-12-31", annualReturnDate: "2026-06-30" },
    });

    // A person's delete (to the recycle bin) is still open when the sync's update reaches the company: it holds the row, the sync waits for it
    // and, once it commits, finds the company gone. The old code read the dates without a lock and updated the company anyway.
    let finishDelete!: () => void;
    const deleteMayFinish = new Promise<void>((resolve) => (finishDelete = resolve));
    let deleting!: () => void;
    const deleteHoldsRow = new Promise<void>((resolve) => (deleting = resolve));
    const person = db.$transaction(async (tx) => {
      await tx.company.update({ where: { id: company.id }, data: { deletedAt: new Date() } });
      deleting();
      await deleteMayFinish;
    });
    await deleteHoldsRow;
    let finished = false;
    const sync = updateCompaniesFromAcra(ctx).then((count) => {
      finished = true;
      return count;
    });
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(finished).toBe(false);
    finishDelete();
    await person;
    const updated = await sync;

    expect(updated).toBe(0);
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).lastArFiledDate).toBeNull();
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "COMPANY_UPDATED", resourceId: company.id } })).toBe(0);
  }, 60_000);
});
