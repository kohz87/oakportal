import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { searchAcraEntities } from "@/server/acra/search-acra-entities";
import { exportAcraEntities } from "@/server/csv-export/export-acra-entities";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

let ws: Awaited<ReturnType<typeof makeWorkspace>>;
let ctx: ReturnType<typeof personCtx>;
let userId: string;

beforeAll(async () => {
  ws = await makeWorkspace("search-escaping");
  const role = await makeRole(ws.id, [["acra", "READ"], ["generation", "READ"], ["templates", "READ"]]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  userId = user.id;
  await makeMembership(user.id, ws.id, role.id);
  ctx = personCtx(user.id, ws.id, role.id);
  const entity = (uen: string, entityName: string) => ({ workspaceId: ws.id, uen, entityName, entityStatus: "Live", entityType: "Local company", dataAsOf: "2026-11-01" });
  await db.acraEntity.createMany({ data: [entity("201604421M", "KOPI LANE HOLDINGS PTE. LTD."), entity("201705555K", "HARBOURLINE LOGISTICS PTE. LTD.")] });
  await db.generatedDocument.create({ data: { workspaceId: ws.id, title: "Kopi Lane 50% notice", status: "DRAFT", content: "<p>x</p>", createdById: userId } as never });
  await db.generatedDocument.create({ data: { workspaceId: ws.id, title: "Harbourline cover", status: "DRAFT", content: "<p>x</p>", createdById: userId } as never });
});

afterAll(async () => {
  await deleteTestWorkspace(db, ws.id);
});

describe("search terms are matched literally", () => {
  it("does not let % or _ match every ACRA row by UEN prefix or name", async () => {
    expect((await searchAcraEntities(ctx, { query: "%%" })).rows).toHaveLength(0);
    expect((await searchAcraEntities(ctx, { query: "__" })).rows).toHaveLength(0);
    expect((await searchAcraEntities(ctx, { query: "2016" })).rows).toHaveLength(1);
    const exported = await exportAcraEntities(ctx, { query: "%%" });
    expect(JSON.stringify(exported)).not.toContain("201604421M");
  });
  it("matches a generated document title containing % only literally", async () => {
    expect(await listGeneratedDocuments(ctx, { status: "all", q: "%" })).toHaveLength(1);
    expect(await listGeneratedDocuments(ctx, { status: "all", q: "_" })).toHaveLength(0);
    expect(await listGeneratedDocuments(ctx, { status: "all", q: "50%" })).toHaveLength(1);
  });
});
