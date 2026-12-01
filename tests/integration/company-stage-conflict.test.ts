import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { setCompanyStage } from "@/server/companies/set-company-stage";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Undo on the stage toast sends the stage it set as expectedStage, so it cannot overwrite a newer change by someone else.
let workspaceId: string;
let ctx: ReturnType<typeof personCtx>;
let nextUen = 0;

async function newCompany(stage: "PROSPECT" | "ACTIVE") {
  nextUen += 1;
  return db.company.create({ data: { workspaceId, uen: "2018123" + String(10 + nextUen) + "K", name: "Kopi Lane Holdings " + nextUen, stage } });
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "34".repeat(32);
  const ws = await makeWorkspace("stage-conflict");
  workspaceId = ws.id;
  const role = await makeRole(ws.id, [["companies", "READ"], ["companies", "UPDATE"]]);
  const user = await makeUser({ name: "Arjun Nair" });
  await makeMembership(user.id, ws.id, role.id);
  ctx = personCtx(user.id, ws.id, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("setCompanyStage with expectedStage", () => {
  it("moves the company when it is still in the stage the person saw", async () => {
    const company = await newCompany("PROSPECT");
    await setCompanyStage(ctx, { companyId: company.id, stage: "ACTIVE", expectedStage: "PROSPECT" });
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).stage).toBe("ACTIVE");
  });

  it("refuses a stale change with a conflict, keeps the newer stage and writes no audit row", async () => {
    const company = await newCompany("PROSPECT");
    // Someone else moves it on while the toast with Undo is still showing.
    await setCompanyStage(ctx, { companyId: company.id, stage: "ACTIVE" });
    await expect(setCompanyStage(ctx, { companyId: company.id, stage: "PROSPECT", expectedStage: "ONBOARDING" })).rejects.toBeInstanceOf(ConflictError);
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).stage).toBe("ACTIVE");
    expect(await db.auditLog.count({ where: { workspaceId, action: "COMPANY_STAGE_CHANGED", resourceId: company.id } })).toBe(1);
  });

  it("still works without expectedStage, and a move to the stage it is already in is a no-op", async () => {
    const company = await newCompany("ACTIVE");
    await setCompanyStage(ctx, { companyId: company.id, stage: "ACTIVE", expectedStage: "PROSPECT" });
    await setCompanyStage(ctx, { companyId: company.id, stage: "DORMANT" });
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).stage).toBe("DORMANT");
  });
});
