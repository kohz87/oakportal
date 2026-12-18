import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { changeCompanyName } from "@/server/companies/change-company-name";
import { updateCompany } from "@/server/companies/update-company";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Changing a company's name keeps the old name as a former name with dates. Every name here is a made-up test value.
const mocks = vi.hoisted(() => ({ failAudit: false }));
vi.mock("@/lib/audit/write-audit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/audit/write-audit")>();
  return {
    ...actual,
    writeAudit: async (...args: Parameters<typeof actual.writeAudit>) => {
      if (mocks.failAudit) throw new Error("Audit store unavailable (test)");
      return actual.writeAudit(...args);
    },
  };
});

const workspaces: string[] = [];
let editor: Ctx;
let viewer: Ctx;
let outsider: Ctx;
let workspaceId: string;
let otherCompanyId: string;
const ALPHA = "ZZ UX TEST Alpha Pte. Ltd.";

async function makeCompany(name: string, incorporationDate: string | null): Promise<string> {
  const row = await db.company.create({
    data: {
      workspaceId,
      uen: "ZZ" + Math.floor(Math.random() * 1e8).toString().padStart(8, "0") + "A",
      name,
      entityType: "PRIVATE_LIMITED",
      status: "LIVE",
      incorporationDate: incorporationDate ? new Date(incorporationDate + "T00:00:00Z") : null,
    },
  });
  return row.id;
}

beforeAll(async () => {
  const ws = await makeWorkspace("name-change");
  const otherWs = await makeWorkspace("name-change-other");
  workspaces.push(ws.id, otherWs.id);
  workspaceId = ws.id;
  const editorRole = await makeRole(ws.id, [["companies", "READ"], ["companies", "UPDATE"]]);
  const viewerRole = await makeRole(ws.id, [["companies", "READ"]]);
  const outsiderRole = await makeRole(ws.id, []);
  const users = await Promise.all([1, 2, 3].map((n) => makeUser({ name: "ZZ UX TEST Person " + n })));
  await makeMembership(users[0]!.id, ws.id, editorRole.id);
  await makeMembership(users[1]!.id, ws.id, viewerRole.id);
  await makeMembership(users[2]!.id, ws.id, outsiderRole.id);
  editor = personCtx(users[0]!.id, ws.id, editorRole.id);
  viewer = personCtx(users[1]!.id, ws.id, viewerRole.id);
  outsider = personCtx(users[2]!.id, ws.id, outsiderRole.id);
  otherCompanyId = (await db.company.create({ data: { workspaceId: otherWs.id, uen: "ZZ00000002B", name: "ZZ UX TEST Other Pte. Ltd.", entityType: "PRIVATE_LIMITED", status: "LIVE" } })).id;
});

beforeEach(() => {
  mocks.failAudit = false;
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("changeCompanyName", () => {
  it("renames, keeps the old name from the incorporation date to the effective date, and writes one audit row", async () => {
    const companyId = await makeCompany(ALPHA, "2020-01-10");
    const result = await changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Beta Pte. Ltd.", effectiveDate: "2026-03-05" });
    expect(result.name).toBe("ZZ UX TEST Beta Pte. Ltd.");
    const company = await db.company.findUniqueOrThrow({ where: { id: companyId } });
    expect(company.name).toBe("ZZ UX TEST Beta Pte. Ltd.");
    // The Profile tab reads these two columns, so it agrees with the Former names card.
    expect(company.formerName).toBe(ALPHA);
    expect(company.dateOfNameChange?.toISOString().slice(0, 10)).toBe("2026-03-05");
    const formerNames = await db.companyFormerName.findMany({ where: { companyId } });
    expect(formerNames).toHaveLength(1);
    expect(formerNames[0]).toMatchObject({ formerName: ALPHA });
    expect(formerNames[0]?.effectiveFrom.toISOString().slice(0, 10)).toBe("2020-01-10");
    expect(formerNames[0]?.effectiveTo?.toISOString().slice(0, 10)).toBe("2026-03-05");
    expect(await db.auditLog.count({ where: { workspaceId, action: "COMPANY_NAME_CHANGED", resourceId: companyId } })).toBe(1);
    expect(await db.auditLog.count({ where: { workspaceId, action: "COMPANY_UPDATED", resourceId: companyId } })).toBe(0);
  });

  it("starts a second former name where the first one ended", async () => {
    const companyId = await makeCompany(ALPHA, "2020-01-10");
    await changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Beta Pte. Ltd.", effectiveDate: "2026-03-05" });
    await changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Gamma Pte. Ltd.", effectiveDate: "2026-09-01" });
    const rows = await db.companyFormerName.findMany({ where: { companyId }, orderBy: { effectiveFrom: "asc" } });
    expect(rows.map((row) => row.formerName)).toEqual([ALPHA, "ZZ UX TEST Beta Pte. Ltd."]);
    expect(rows[1]?.effectiveFrom.toISOString().slice(0, 10)).toBe("2026-03-05");
    expect(rows[1]?.effectiveTo?.toISOString().slice(0, 10)).toBe("2026-09-01");
  });

  it("uses the effective date for both ends when the company has no incorporation date and no earlier name", async () => {
    const companyId = await makeCompany(ALPHA, null);
    await changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Delta Pte. Ltd.", effectiveDate: "2026-03-05" });
    const [row] = await db.companyFormerName.findMany({ where: { companyId } });
    expect(row?.effectiveFrom.getTime()).toBe(row?.effectiveTo?.getTime());
  });

  it("refuses an effective date before incorporation, with nothing written", async () => {
    const companyId = await makeCompany(ALPHA, "2020-01-10");
    await expect(changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Epsilon Pte. Ltd.", effectiveDate: "2019-06-01" })).rejects.toMatchObject({
      fieldErrors: { effectiveDate: [expect.stringContaining("incorporated")] },
    });
    expect((await db.company.findUniqueOrThrow({ where: { id: companyId } })).name).toBe(ALPHA);
    expect(await db.companyFormerName.count({ where: { companyId } })).toBe(0);
  });

  // REGRESSION: a backdated second rename used to be recorded from the incorporation date, overlapping the first record.
  it("refuses a second rename dated before the last former name ended, and writes nothing", async () => {
    const companyId = await makeCompany(ALPHA, "2020-01-10");
    await changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Beta Pte. Ltd.", effectiveDate: "2026-03-05" });
    const audits = await db.auditLog.count({ where: { workspaceId, resourceId: companyId } });
    await expect(changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Gamma Pte. Ltd.", effectiveDate: "2025-01-01" })).rejects.toMatchObject({
      fieldErrors: { effectiveDate: [expect.stringContaining("5 Mar 2026")] },
    });
    const company = await db.company.findUniqueOrThrow({ where: { id: companyId } });
    expect(company.name).toBe("ZZ UX TEST Beta Pte. Ltd.");
    expect(company.formerName).toBe(ALPHA);
    expect(await db.companyFormerName.count({ where: { companyId } })).toBe(1);
    expect(await db.auditLog.count({ where: { workspaceId, resourceId: companyId } })).toBe(audits);
  });

  // A migrated company holds its former name only in its own columns, with no former-name row.
  it("keeps a name held only in the company's own columns as a former name, and starts the new record after it", async () => {
    const companyId = await makeCompany(ALPHA, "2020-01-10");
    await db.company.update({ where: { id: companyId }, data: { formerName: "ZZ UX TEST Migrated Old Pte. Ltd.", dateOfNameChange: new Date("2022-06-01T00:00:00Z") } });
    await expect(changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Beta Pte. Ltd.", effectiveDate: "2021-01-01" })).rejects.toMatchObject({
      fieldErrors: { effectiveDate: [expect.stringContaining("1 Jun 2022")] },
    });
    expect(await db.companyFormerName.count({ where: { companyId } })).toBe(0);
    await changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Beta Pte. Ltd.", effectiveDate: "2026-03-05" });
    const rows = await db.companyFormerName.findMany({ where: { companyId }, orderBy: { effectiveTo: "asc" } });
    expect(rows.map((row) => row.formerName)).toEqual(["ZZ UX TEST Migrated Old Pte. Ltd.", ALPHA]);
    expect(rows[0]?.effectiveFrom.toISOString().slice(0, 10)).toBe("2020-01-10");
    expect(rows[0]?.effectiveTo?.toISOString().slice(0, 10)).toBe("2022-06-01");
    expect(rows[1]?.effectiveFrom.toISOString().slice(0, 10)).toBe("2022-06-01");
    expect(rows[1]?.effectiveTo?.toISOString().slice(0, 10)).toBe("2026-03-05");
    const company = await db.company.findUniqueOrThrow({ where: { id: companyId } });
    expect(company.formerName).toBe(ALPHA);
  });

  it("keeps a name held with no date as a row dated 'not recorded', and the new record starts at incorporation", async () => {
    const companyId = await makeCompany(ALPHA, "2020-01-10");
    await db.company.update({ where: { id: companyId }, data: { formerName: "ZZ UX TEST Undated Old Pte. Ltd.", dateOfNameChange: null } });
    await changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Beta Pte. Ltd.", effectiveDate: "2026-03-05" });
    const rows = await db.companyFormerName.findMany({ where: { companyId }, orderBy: { effectiveTo: "asc" } });
    expect(rows.map((row) => row.formerName)).toEqual(["ZZ UX TEST Undated Old Pte. Ltd.", ALPHA]);
    expect(rows[0]?.effectiveFrom.toISOString().slice(0, 10)).toBe("1900-01-01");
    expect(rows[0]?.effectiveTo?.toISOString().slice(0, 10)).toBe("1900-01-01");
    expect(rows[1]?.effectiveFrom.toISOString().slice(0, 10)).toBe("2020-01-10");
    expect(rows[1]?.effectiveTo?.toISOString().slice(0, 10)).toBe("2026-03-05");
    // A later rename still dates from the last real end, not from the unrecorded one.
    await changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Gamma Pte. Ltd.", effectiveDate: "2026-09-01" });
    expect(await db.companyFormerName.count({ where: { companyId } })).toBe(3);
  });

  it("does not add a second row when the column's name already has one", async () => {
    const companyId = await makeCompany(ALPHA, "2020-01-10");
    await changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Beta Pte. Ltd.", effectiveDate: "2026-03-05" });
    await changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Gamma Pte. Ltd.", effectiveDate: "2026-09-01" });
    expect(await db.companyFormerName.count({ where: { companyId } })).toBe(2);
  });

  it("refuses bad input with nothing written", async () => {
    const companyId = await makeCompany(ALPHA, "2020-01-10");
    const before = await db.companyFormerName.count({ where: { companyId } });
    await expect(changeCompanyName(editor, { companyId, newName: "  ZZ UX TEST   Alpha Pte. Ltd. ", effectiveDate: "2026-03-05" })).rejects.toBeInstanceOf(ValidationError);
    await expect(changeCompanyName(editor, { companyId, newName: "   ", effectiveDate: "2026-03-05" })).rejects.toBeInstanceOf(ValidationError);
    await expect(changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Zeta Pte. Ltd.", effectiveDate: "2099-01-01" })).rejects.toBeInstanceOf(ValidationError);
    await expect(changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Zeta Pte. Ltd.", effectiveDate: "2026-13-45" })).rejects.toBeInstanceOf(ValidationError);
    await expect(changeCompanyName(viewer, { companyId, newName: "ZZ UX TEST Zeta Pte. Ltd.", effectiveDate: "2026-03-05" })).rejects.toBeInstanceOf(PermissionError);
    await expect(changeCompanyName(outsider, { companyId, newName: "ZZ UX TEST Zeta Pte. Ltd.", effectiveDate: "2026-03-05" })).rejects.toBeInstanceOf(PermissionError);
    await expect(changeCompanyName({ ...editor, actor: "agent" } as Ctx, { companyId, newName: "ZZ UX TEST Zeta Pte. Ltd.", effectiveDate: "2026-03-05" })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.company.findUniqueOrThrow({ where: { id: companyId } })).name).toBe(ALPHA);
    expect(await db.companyFormerName.count({ where: { companyId } })).toBe(before);
  });

  it("refuses a deleted company with NotFoundError", async () => {
    const companyId = await makeCompany(ALPHA, "2020-01-10");
    await db.company.update({ where: { id: companyId }, data: { deletedAt: new Date() } });
    await expect(changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Eta Pte. Ltd.", effectiveDate: "2026-03-05" })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("refuses another workspace's company with NotFoundError", async () => {
    await expect(changeCompanyName(editor, { companyId: otherCompanyId, newName: "ZZ UX TEST Theta Pte. Ltd.", effectiveDate: "2026-03-05" })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("writes nothing when the audit entry fails", async () => {
    const companyId = await makeCompany(ALPHA, "2020-01-10");
    mocks.failAudit = true;
    await expect(changeCompanyName(editor, { companyId, newName: "ZZ UX TEST Iota Pte. Ltd.", effectiveDate: "2026-03-05" })).rejects.toThrow("Audit store unavailable");
    mocks.failAudit = false;
    expect((await db.company.findUniqueOrThrow({ where: { id: companyId } })).name).toBe(ALPHA);
    expect(await db.companyFormerName.count({ where: { companyId } })).toBe(0);
  });

  it("a plain name edit through updateCompany still works and writes no former name", async () => {
    const companyId = await makeCompany(ALPHA, "2020-01-10");
    await updateCompany(editor, { companyId, name: "ZZ UX TEST Alpha Pte Ltd" });
    expect((await db.company.findUniqueOrThrow({ where: { id: companyId } })).name).toBe("ZZ UX TEST Alpha Pte Ltd");
    expect(await db.companyFormerName.count({ where: { companyId } })).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId, action: "COMPANY_UPDATED", resourceId: companyId } })).toBe(1);
  });
});
