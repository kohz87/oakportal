import "./load-test-env";
import { describe, expect, it } from "vitest";
import { writeAudit } from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

async function setup(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

describe("writeAudit", () => {
  it("writes through a raw transaction", async () => {
    const { ws, user, ctx } = await setup("audit-raw");
    await db.$transaction((tx) =>
      writeAudit(tx, ctx, { action: "TEST_RAW", resource: "companies", resourceId: "c1", summary: "raw write" }),
    );
    const row = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ws.id, action: "TEST_RAW" } });
    expect(row).toMatchObject({
      actorName: "Mei Ling Tan",
      actorId: user.id,
      actorType: "PERSON",
      channel: "PORTAL",
      resource: "companies",
    });
  });

  it("writes through a scoped transaction and maps agent and client-link values", async () => {
    const { ws, ctx } = await setup("audit-scoped");
    const agentCtx: Ctx = { ...ctx, actor: "agent", channel: "client-link" };
    await getScopedDb(agentCtx).$transaction((tx) =>
      writeAudit(tx, agentCtx, { action: "TEST_SCOPED", resource: "forms", summary: "scoped write" }),
    );
    const row = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ws.id, action: "TEST_SCOPED" } });
    expect(row).toMatchObject({ actorType: "AGENT", channel: "CLIENT_LINK", workspaceId: ws.id });
  });
});
