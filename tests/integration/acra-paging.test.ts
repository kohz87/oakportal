import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { getAcraEntity } from "@/server/acra/get-acra-entity";
import { searchAcraEntities } from "@/server/acra/search-acra-entities";
import { loadCompanyVerification } from "@/server/companies/load-company-verification";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Made-up ZZ UX TEST records: 120 live and ceased entities whose names, statuses and due dates are spread so that every order is checkable.
let wsId = "";
let ctx: ReturnType<typeof personCtx>;
const ZZ = (i: number) => "ZZ UX TEST " + String(i).padStart(3, "0");
const uenOf = (i: number) => "ZZ" + String(10000 + i) + "X";

beforeAll(async () => {
  const ws = await makeWorkspace("acra-paging");
  wsId = ws.id;
  const role = await makeRole(ws.id, [["acra", "READ"], ["companies", "READ"]]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  ctx = personCtx(user.id, ws.id, role.id);
  await db.acraEntity.createMany({
    data: Array.from({ length: 120 }, (_, i) => ({
      workspaceId: ws.id,
      uen: uenOf(i),
      entityName: ZZ(i),
      entityStatus: i % 3 === 0 ? "Live Company" : i % 3 === 1 ? "Struck Off" : "Cancelled",
      entityType: "Local Company",
      // Every fifth record has a real due date, every fifth + 1 has "na", the rest are blank.
      accountDueDate: i % 5 === 0 ? "2027-" + String((i % 12) + 1).padStart(2, "0") + "-" + String((i % 27) + 1).padStart(2, "0") : i % 5 === 1 ? "na" : null,
      dataAsOf: "2026-12-01",
    })),
  });
  await db.acraSyncState.create({ data: { workspaceId: ws.id, id: "main", entityCount: 120 } });
});
afterAll(async () => {
  if (wsId) await deleteTestWorkspace(db, wsId);
});

const uens = (rows: { uen: string }[]) => rows.map((row) => row.uen);

describe("ACRA records paging", () => {
  it("pages by name with no row repeated or missing, and reports the sync's count", async () => {
    const seen: string[] = [];
    for (const page of [1, 2, 3]) {
      const result = await searchAcraEntities(ctx, { query: "", page });
      expect(result.total).toBe(120);
      seen.push(...uens(result.rows));
    }
    expect(seen).toHaveLength(120);
    expect(new Set(seen).size).toBe(120);
    expect(seen).toEqual(Array.from({ length: 120 }, (_, i) => uenOf(i)));
  });

  // Regression: the browser sorted only the 50 rows it had, so sorting by Status sorted one page.
  it("sorts the whole register by a column before it cuts the pages", async () => {
    const first = await searchAcraEntities(ctx, { query: "", sort: { key: "entityStatus", dir: "asc" } });
    const second = await searchAcraEntities(ctx, { query: "", page: 2, sort: { key: "entityStatus", dir: "asc" } });
    const statuses = [...first.rows, ...second.rows].map((row) => row.entityStatus);
    expect(statuses.slice(0, 40).every((status) => status === "Cancelled")).toBe(true);
    expect(statuses.slice(40, 80).every((status) => status === "Live Company")).toBe(true);
    expect(statuses.slice(80).every((status) => status === "Struck Off")).toBe(true);
    // The tie-break is UEN, so each status group runs in UEN order.
    expect(uens(first.rows).slice(0, 40)).toEqual([...uens(first.rows).slice(0, 40)].sort());
  });

  it("puts blank dates and na last in both directions", async () => {
    for (const dir of ["asc", "desc"] as const) {
      const all = [];
      for (const page of [1, 2, 3]) all.push(...(await searchAcraEntities(ctx, { query: "", page, sort: { key: "accountDueDate", dir } })).rows);
      expect(all).toHaveLength(120);
      const dates = all.map((row) => row.accountDueDate);
      const real = dates.filter((date) => date && date !== "na");
      expect(real).toHaveLength(24);
      expect(dates.slice(0, 24)).toEqual(real);
      expect(real).toEqual([...real].sort(dir === "asc" ? undefined : (a, b) => String(b).localeCompare(String(a))));
      expect(dates.slice(24).every((date) => date === "na" || date === null)).toBe(true);
      expect(new Set(uens(all)).size).toBe(120);
    }
  });

  // Regression: "na" in a text column sorted in among the real values.
  it("puts blank and na text last in both directions", async () => {
    const where = (index: number) => ({ workspaceId_uen: { workspaceId: wsId, uen: uenOf(index) } });
    await db.acraEntity.update({ where: where(3), data: { buildingName: "ALPHA HOUSE" } });
    await db.acraEntity.update({ where: where(4), data: { buildingName: "ZENITH TOWER" } });
    await db.acraEntity.update({ where: where(5), data: { buildingName: "na" } });
    for (const dir of ["asc", "desc"] as const) {
      const all = [];
      for (const page of [1, 2, 3]) all.push(...(await searchAcraEntities(ctx, { query: "", page, sort: { key: "buildingName", dir } })).rows);
      const names = all.map((row) => row.buildingName);
      expect(names.slice(0, 2)).toEqual(dir === "asc" ? ["ALPHA HOUSE", "ZENITH TOWER"] : ["ZENITH TOWER", "ALPHA HOUSE"]);
      expect(names.slice(2).every((name) => name === null || name === "na")).toBe(true);
      expect(new Set(uens(all)).size).toBe(120);
    }
  });

  it("counts a search, clamps a page past the end, and finds one record by UEN", async () => {
    const result = await searchAcraEntities(ctx, { query: "zz ux test 1", page: 50 });
    expect(result.total).toBe(20);
    expect(result.page).toBe(1);
    expect(result.rows).toHaveLength(20);
    expect((await getAcraEntity(ctx, " zz10077x "))?.entityName).toBe(ZZ(77));
    expect(await getAcraEntity(ctx, "ZZ99999X")).toBeNull();
  });
});

describe("a company's ACRA record", () => {
  it("is found whatever the case or spaces of the company's UEN, and carries ACRA's two filing dates", async () => {
    await db.acraEntity.update({ where: { workspaceId_uen: { workspaceId: wsId, uen: uenOf(0) } }, data: { annualReturnDate: "2026-06-28" } });
    for (const typed of [uenOf(0), " " + uenOf(0).toLowerCase() + " "]) {
      const found = await loadCompanyVerification(ctx, { id: "none", uen: typed });
      expect(found.acra).toMatchObject({ entityStatus: "Live Company", annualReturnDate: "2026-06-28", accountDueDate: "2027-01-01" });
    }
  });
});
