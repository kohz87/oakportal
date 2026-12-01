import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { createCompany } from "@/server/companies/create-company";
import { countGeneratedDocuments } from "@/server/generation/count-generated-documents";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const created: string[] = [];
const GRANTS: [string, PermissionAction][] = [
  ["generation", "READ"],
  ["generation", "CREATE"],
  ["templates", "READ"],
  ["companies", "READ"],
  ["companies", "CREATE"],
];

describe("generated documents of one batch", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("lists only the documents the given batch made", async () => {
    const ws = await makeWorkspace("gd-batch-filter");
    created.push(ws.id);
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const first = await createCompany(ctx, { uen: "202699301k", name: "Kopi Lane Holdings Pte Ltd" });
    const second = await createCompany(ctx, { uen: "202699302k", name: "Teh Street Trading Pte Ltd" });
    const template = await db.documentTemplate.create({
      data: { workspaceId: ws.id, name: "Board resolution", content: "<p>Resolved.</p>", placeholders: [], createdById: user.id },
    });
    const one = await startGenerationBatch(ctx, { templateIds: [template.id], companyIds: [first.id], masterValues: {} });
    const two = await startGenerationBatch(ctx, { templateIds: [template.id], companyIds: [second.id], masterValues: {} });

    const everything = await listGeneratedDocuments(ctx, {});
    expect(everything).toHaveLength(2);

    const onlyOne = await listGeneratedDocuments(ctx, { batchId: one.batchId });
    expect(onlyOne.map((row) => row.id)).toEqual(one.items.map((item) => item.documentId));

    const onlyTwo = await listGeneratedDocuments(ctx, { batchId: two.batchId });
    expect(onlyTwo.map((row) => row.id)).toEqual(two.items.map((item) => item.documentId));

    expect(await listGeneratedDocuments(ctx, { batchId: "no-such-batch" })).toEqual([]);

    // The status counts follow the batch too.
    expect((await countGeneratedDocuments(ctx)).all).toBe(2);
    expect((await countGeneratedDocuments(ctx, one.batchId)).all).toBe(1);
    expect((await countGeneratedDocuments(ctx, "no-such-batch")).all).toBe(0);
  });

  it("returns nothing for another workspace's batch id", async () => {
    const mine = await makeWorkspace("gd-batch-mine");
    const theirs = await makeWorkspace("gd-batch-theirs");
    created.push(mine.id, theirs.id);
    const myRole = await makeRole(mine.id, GRANTS);
    const theirRole = await makeRole(theirs.id, GRANTS);
    const me = await makeUser({ name: "Mei Ling Tan" });
    const them = await makeUser({ name: "Priya Raman" });
    await makeMembership(me.id, mine.id, myRole.id);
    await makeMembership(them.id, theirs.id, theirRole.id);
    const myCtx = personCtx(me.id, mine.id, myRole.id);
    const theirCtx = personCtx(them.id, theirs.id, theirRole.id);
    const company = await createCompany(theirCtx, { uen: "202699303k", name: "Rojak Road Trading Pte Ltd" });
    const template = await db.documentTemplate.create({
      data: { workspaceId: theirs.id, name: "Board resolution", content: "<p>Resolved.</p>", placeholders: [], createdById: them.id },
    });
    const batch = await startGenerationBatch(theirCtx, { templateIds: [template.id], companyIds: [company.id], masterValues: {} });
    expect(await listGeneratedDocuments(theirCtx, { batchId: batch.batchId })).toHaveLength(1);
    expect(await listGeneratedDocuments(myCtx, { batchId: batch.batchId })).toEqual([]);
    expect((await countGeneratedDocuments(myCtx, batch.batchId)).all).toBe(0);
  });
});
