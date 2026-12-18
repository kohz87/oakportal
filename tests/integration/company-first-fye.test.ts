import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { getFirstFinancialYear } from "@/server/companies/get-first-financial-year";
import { updateCompany } from "@/server/companies/update-company";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The first financial year end: read by one rule (an earlier stored period, then the year end rule), and written only when
// the person changes the year on the edit page. Every name here is a made-up test value.
const workspaces: string[] = [];
let editor: Ctx;
let viewer: Ctx;
let workspaceId: string;

async function makeCompany(incorporationDate: string, day: number | null, month: number | null): Promise<string> {
  const row = await db.company.create({
    data: {
      workspaceId,
      uen: "ZZ" + Math.floor(Math.random() * 1e8).toString().padStart(8, "0") + "C",
      name: "ZZ UX TEST FYE Pte. Ltd.",
      entityType: "PRIVATE_LIMITED",
      status: "LIVE",
      incorporationDate: new Date(incorporationDate + "T00:00:00Z"),
      financialYearEndDay: day,
      financialYearEndMonth: month,
    },
  });
  return row.id;
}

beforeAll(async () => {
  const ws = await makeWorkspace("first-fye");
  workspaces.push(ws.id);
  workspaceId = ws.id;
  const editorRole = await makeRole(ws.id, [["companies", "READ"], ["companies", "UPDATE"]]);
  const viewerRole = await makeRole(ws.id, [["companies", "READ"]]);
  const users = await Promise.all([1, 2].map((n) => makeUser({ name: "ZZ UX TEST Person " + n })));
  await makeMembership(users[0]!.id, ws.id, editorRole.id);
  await makeMembership(users[1]!.id, ws.id, viewerRole.id);
  editor = personCtx(users[0]!.id, ws.id, editorRole.id);
  viewer = personCtx(users[1]!.id, ws.id, viewerRole.id);
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("first financial year end", () => {
  it("is derived from the incorporation date and year end, then written as a confirmed period when the year changes", async () => {
    const companyId = await makeCompany("2020-07-01", 31, 12);
    expect(await getFirstFinancialYear(editor, { companyId })).toBe(2020);
    await updateCompany(editor, { companyId, firstFinancialYear: 2021 });
    const period = await db.companyFinancialPeriod.findFirstOrThrow({ where: { companyId } });
    expect(period.periodStart.toISOString().slice(0, 10)).toBe("2020-07-01");
    expect(period.periodEnd.toISOString().slice(0, 10)).toBe("2021-12-31");
    expect(period.provenance).toBe("CONFIRMED");
    expect(await getFirstFinancialYear(editor, { companyId })).toBe(2021);
    expect(await db.auditLog.count({ where: { workspaceId, action: "FINANCIAL_PERIOD_CONFIRMED", resourceId: companyId } })).toBe(1);
  });

  // REGRESSION: a stored first period used to overlap its own replacement, so the year could not be changed a second time.
  it("changes the year again: the stored first period is replaced, not refused as an overlap", async () => {
    const companyId = await makeCompany("2020-07-01", 31, 12);
    await updateCompany(editor, { companyId, firstFinancialYear: 2021 });
    await updateCompany(editor, { companyId, firstFinancialYear: 2020 });
    const periods = await db.companyFinancialPeriod.findMany({ where: { companyId } });
    expect(periods).toHaveLength(1);
    expect(periods[0]!.periodStart.toISOString().slice(0, 10)).toBe("2020-07-01");
    expect(periods[0]!.periodEnd.toISOString().slice(0, 10)).toBe("2020-12-31");
    expect(await getFirstFinancialYear(editor, { companyId })).toBe(2020);
    expect(await db.auditLog.count({ where: { workspaceId, action: "FINANCIAL_PERIOD_REMOVED", resourceId: companyId } })).toBe(1);
  });

  it("shows the overlap day first, not as ISO dates", async () => {
    const companyId = await makeCompany("2020-07-01", 31, 12);
    await db.companyFinancialPeriod.create({
      data: { workspaceId, companyId, periodStart: new Date("2021-06-01T00:00:00Z"), periodEnd: new Date("2022-05-31T00:00:00Z"), provenance: "CONFIRMED" },
    });
    await expect(updateCompany(editor, { companyId, firstFinancialYear: 2021 })).rejects.toThrow(/1 Jun 2021 to 31 May 2022/);
  });

  it("refuses a period longer than 18 months with a field error on the year", async () => {
    const companyId = await makeCompany("2020-03-10", 31, 12);
    await expect(updateCompany(editor, { companyId, firstFinancialYear: 2021 })).rejects.toBeInstanceOf(ValidationError);
    await expect(updateCompany(editor, { companyId, firstFinancialYear: 2021 })).rejects.toMatchObject({
      fieldErrors: { firstFinancialYear: expect.any(Array) },
    });
    expect(await db.companyFinancialPeriod.count({ where: { companyId } })).toBe(0);
  });

  it("refuses an overlap and does not apply the other fields of the same save", async () => {
    const companyId = await makeCompany("2020-07-01", 31, 12);
    await db.companyFinancialPeriod.create({
      data: {
        workspaceId,
        companyId,
        periodStart: new Date("2021-06-01T00:00:00Z"),
        periodEnd: new Date("2022-05-31T00:00:00Z"),
        provenance: "CONFIRMED",
      },
    });
    await expect(updateCompany(editor, { companyId, name: "ZZ UX TEST Overlap Pte. Ltd.", firstFinancialYear: 2021 })).rejects.toBeInstanceOf(ValidationError);
    expect((await db.company.findUniqueOrThrow({ where: { id: companyId } })).name).toBe("ZZ UX TEST FYE Pte. Ltd.");
  });

  it("refuses the year when the incorporation date or the year end is missing", async () => {
    const companyId = await makeCompany("2020-07-01", null, null);
    await expect(updateCompany(editor, { companyId, firstFinancialYear: 2021 })).rejects.toThrow("Set the incorporation date and financial year end first.");
  });

  it("writes no period when the key is left out, even if the incorporation date changes in the same save", async () => {
    const companyId = await makeCompany("2020-07-01", 31, 12);
    const before = await db.companyFinancialPeriod.count({ where: { companyId } });
    await updateCompany(editor, { companyId, incorporationDate: "2020-08-01" });
    expect(await db.companyFinancialPeriod.count({ where: { companyId } })).toBe(before);
  });

  it("refuses an agent and a viewer, and a rejected save writes nothing else", async () => {
    const companyId = await makeCompany("2020-07-01", 31, 12);
    await expect(updateCompany({ ...editor, actor: "agent" } as Ctx, { companyId, firstFinancialYear: 2021 })).rejects.toBeInstanceOf(PermissionError);
    await expect(updateCompany(viewer, { companyId, name: "ZZ UX TEST Changed Pte. Ltd.", firstFinancialYear: 2021 })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.company.findUniqueOrThrow({ where: { id: companyId } })).name).toBe("ZZ UX TEST FYE Pte. Ltd.");
  });

  // REGRESSION: setting the first year to the end of P2 used to delete P1 and rewrite P2 from the incorporation date, wiping its notes.
  it("refuses a first FYE that would absorb a later stored period, and keeps both periods", async () => {
    const companyId = await makeCompany("2025-10-01", 31, 12);
    await db.companyFinancialPeriod.create({ data: { workspaceId, companyId, periodStart: new Date("2025-10-01T00:00:00Z"), periodEnd: new Date("2025-12-31T00:00:00Z"), provenance: "CONFIRMED" } });
    await db.companyFinancialPeriod.create({
      data: { workspaceId, companyId, periodStart: new Date("2026-01-01T00:00:00Z"), periodEnd: new Date("2026-12-31T00:00:00Z"), provenance: "CONFIRMED", yearsOfAssessment: [2027], notes: "ZZ UX TEST second period" },
    });
    await expect(updateCompany(editor, { companyId, firstFinancialYear: 2026 })).rejects.toMatchObject({
      fieldErrors: { firstFinancialYear: ["A later financial period is already stored. Change periods on the Services tab."] },
    });
    const periods = await db.companyFinancialPeriod.findMany({ where: { companyId }, orderBy: { periodStart: "asc" } });
    expect(periods.map((p) => p.periodStart.toISOString().slice(0, 10))).toEqual(["2025-10-01", "2026-01-01"]);
    expect(periods[1]).toMatchObject({ yearsOfAssessment: [2027], notes: "ZZ UX TEST second period" });
  });

  it("moves the stored first period's start with the incorporation date", async () => {
    const companyId = await makeCompany("2020-07-01", 31, 12);
    await updateCompany(editor, { companyId, firstFinancialYear: 2021 });
    await updateCompany(editor, { companyId, incorporationDate: "2020-09-15" });
    const period = await db.companyFinancialPeriod.findFirstOrThrow({ where: { companyId } });
    expect(period.periodStart.toISOString().slice(0, 10)).toBe("2020-09-15");
    expect(period.periodEnd.toISOString().slice(0, 10)).toBe("2021-12-31");
    expect(await getFirstFinancialYear(editor, { companyId })).toBe(2021);
    expect(await db.auditLog.count({ where: { workspaceId, action: "FINANCIAL_PERIOD_MOVED", resourceId: companyId } })).toBe(1);
  });

  it("moves the first period and changes the first year in one save", async () => {
    const companyId = await makeCompany("2020-07-01", 31, 12);
    await updateCompany(editor, { companyId, firstFinancialYear: 2021 });
    await updateCompany(editor, { companyId, incorporationDate: "2020-09-15", firstFinancialYear: 2020 });
    const periods = await db.companyFinancialPeriod.findMany({ where: { companyId } });
    expect(periods).toHaveLength(1);
    expect(periods[0]!.periodStart.toISOString().slice(0, 10)).toBe("2020-09-15");
    expect(periods[0]!.periodEnd.toISOString().slice(0, 10)).toBe("2020-12-31");
  });

  it("refuses an incorporation date that would break the first period, on the incorporation date field, and saves nothing", async () => {
    const companyId = await makeCompany("2020-07-01", 31, 12);
    await updateCompany(editor, { companyId, firstFinancialYear: 2021 });
    await expect(updateCompany(editor, { companyId, name: "ZZ UX TEST Moved Pte. Ltd.", incorporationDate: "2019-12-01" })).rejects.toMatchObject({
      fieldErrors: { incorporationDate: [expect.stringContaining("18 months")] },
    });
    const company = await db.company.findUniqueOrThrow({ where: { id: companyId } });
    expect(company.name).toBe("ZZ UX TEST FYE Pte. Ltd.");
    expect(company.incorporationDate?.toISOString().slice(0, 10)).toBe("2020-07-01");
    expect((await db.companyFinancialPeriod.findFirstOrThrow({ where: { companyId } })).periodStart.toISOString().slice(0, 10)).toBe("2020-07-01");
  });

  it("refuses a changed year end and a changed first FYE in one save, and writes nothing", async () => {
    const companyId = await makeCompany("2020-07-01", 31, 12);
    await expect(updateCompany(editor, { companyId, financialYearEndDay: 30, financialYearEndMonth: 6, fyeChange: "corrected", firstFinancialYear: 2021 })).rejects.toMatchObject({
      fieldErrors: { firstFinancialYear: ["Change the year end and the first FYE in two saves."] },
    });
    const company = await db.company.findUniqueOrThrow({ where: { id: companyId } });
    expect(company.financialYearEndMonth).toBe(12);
    expect(await db.companyFinancialPeriod.count({ where: { companyId } })).toBe(0);
  });
});
