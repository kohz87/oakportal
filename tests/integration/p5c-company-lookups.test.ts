import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listCompanyEnvelopeChoices } from "@/server/esigning/list-company-envelope-choices";
import { findGenerationCompany } from "@/server/generation/find-generation-company";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [["esigning", "READ"], ["companies", "READ"]];
const CODE = "39fa0ed3-334c-4e0a-9d7e-0c2b1a3f4e5d";
let workspaceId: string;
let otherWorkspaceId: string;
let ctx: Ctx;
let bareCtx: Ctx;
let userId: string;
let kopiId: string;
let otherCompanyId: string;
let foreignCompanyId: string;
let removedCompanyId: string;
let certificate = 0;

async function envelope(workspace: string, companyId: string | null, title: string, extra: Record<string, unknown> = {}) {
  certificate += 1;
  return db.esigningEnvelope.create({ data: { workspaceId: workspace, companyId, createdById: userId, title, status: "DRAFT", certificateId: "OAK-P5C-" + workspace.slice(-6) + "-" + certificate, ...extra } as never });
}

beforeAll(async () => {
  const ws = await makeWorkspace("p5c-lookups");
  const other = await makeWorkspace("p5c-lookups-other");
  const role = await makeRole(ws.id, GRANTS);
  const bare = await makeRole(ws.id, []);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const bareUser = await makeUser({ name: "Arjun Nair" });
  await makeMembership(user.id, ws.id, role.id);
  await makeMembership(bareUser.id, ws.id, bare.id);
  workspaceId = ws.id;
  otherWorkspaceId = other.id;
  userId = user.id;
  ctx = personCtx(user.id, ws.id, role.id);
  bareCtx = personCtx(bareUser.id, ws.id, bare.id);
  kopiId = (await db.company.create({ data: { workspaceId, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } })).id;
  otherCompanyId = (await db.company.create({ data: { workspaceId, uen: "201604421M", name: "Harbourline Logistics Pte. Ltd." } })).id;
  removedCompanyId = (await db.company.create({ data: { workspaceId, uen: "201700001A", name: "Removed Co Pte. Ltd.", deletedAt: new Date() } })).id;
  foreignCompanyId = (await db.company.create({ data: { workspaceId: otherWorkspaceId, uen: "201900001B", name: "Foreign Co Pte. Ltd." } })).id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await deleteTestWorkspace(db, otherWorkspaceId);
});

describe("findGenerationCompany", () => {
  it("finds a live company of this workspace in the wizard's shape", async () => {
    expect(await findGenerationCompany(ctx, kopiId)).toEqual({ id: kopiId, name: "Kopi Lane Holdings Pte. Ltd.", uen: "201812345K" });
  });
  it("returns null for a wrong, removed or other-workspace company", async () => {
    expect(await findGenerationCompany(ctx, "nope")).toBeNull();
    expect(await findGenerationCompany(ctx, removedCompanyId)).toBeNull();
    expect(await findGenerationCompany(ctx, foreignCompanyId)).toBeNull();
  });
  it("needs permission to read companies", async () => {
    await expect(findGenerationCompany(bareCtx, kopiId)).rejects.toThrow(PermissionError);
  });
});

describe("listCompanyEnvelopeChoices", () => {
  it("lists only this company's live envelopes, newest first, with readable titles and status words", async () => {
    await envelope(workspaceId, kopiId, "Engagement letter", { status: "SENT", createdAt: new Date("2026-11-01T00:00:00Z") });
    await envelope(workspaceId, kopiId, CODE, { createdAt: new Date("2026-11-20T00:00:00Z") });
    await envelope(workspaceId, kopiId, "Removed one", { deletedAt: new Date() });
    await envelope(workspaceId, otherCompanyId, "Someone else's");
    await envelope(otherWorkspaceId, foreignCompanyId, "Foreign");
    const choices = await listCompanyEnvelopeChoices(ctx, { companyId: kopiId });
    expect(choices.map((choice) => choice.title)).toEqual(["Envelope · Kopi Lane Holdings · 20 Nov 2026", "Engagement letter"]);
    expect(choices.map((choice) => choice.status)).toEqual(["Draft", "Sent"]);
    expect(await listCompanyEnvelopeChoices(ctx, { companyId: foreignCompanyId })).toEqual([]);
  });
  it("needs permission to read e-signing", async () => {
    await expect(listCompanyEnvelopeChoices(bareCtx, { companyId: kopiId })).rejects.toThrow(PermissionError);
  });
});
