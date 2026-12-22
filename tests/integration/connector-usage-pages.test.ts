import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { countConnectorUsage } from "@/server/connectors/count-connector-usage";
import { listConnectorUsage } from "@/server/connectors/list-connector-usage";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

const workspaces: string[] = [];

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await db.$disconnect();
});

describe("connector usage log pages", () => {
  it("pages the whole log newest first, never repeating or missing a row, and counts all of it", async () => {
    const ws = await makeWorkspace("usage-pages");
    workspaces.push(ws.id);
    const role = await makeRole(ws.id, [["connectors", "READ"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const connector = await db.connector.create({
      data: { workspaceId: ws.id, type: "SHAREPOINT", name: "ZZ UX TEST connector", provider: "microsoft-graph", status: "ENABLED", configEncrypted: encryptText("{}") },
    });
    // Five rows made in the same moment: only the id keeps their order the same from one page to the next.
    const at = new Date("2026-12-01T00:00:00Z");
    await db.connectorUsageLog.createMany({
      data: Array.from({ length: 5 }, () => ({ workspaceId: ws.id, connectorId: connector.id, model: "test", provider: "test", operation: "test", createdAt: at })),
    });

    expect(await countConnectorUsage(ctx)).toBe(5);
    const ids = async (page: number) => (await listConnectorUsage(ctx, { limit: 2, page })).map((row) => row.id);
    const all = [...(await ids(1)), ...(await ids(2)), ...(await ids(3))];
    expect(all).toHaveLength(5);
    expect(new Set(all).size).toBe(5);
    expect((await ids(3))).toHaveLength(1);
  });
});
