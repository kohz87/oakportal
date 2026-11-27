import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { writeAuditInAllWorkspaces } from "@/lib/backup/lock/write-audit-in-all-workspaces";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const ACTION = "TEST_IP_SCOPE_AUDIT";

afterAll(async () => {
  await db.auditLog.deleteMany({ where: { action: ACTION } });
});

describe("writeAuditInAllWorkspaces keeps the staff IP in one workspace", () => {
  it("records the address only where the change was made", async () => {
    const home = await makeWorkspace("ip-scope-home");
    const other = await makeWorkspace("ip-scope-other");
    const user = await makeUser({ name: "Mei Ling Tan" });
    const ctx = { ...personCtx(user.id, home.id, "role-x"), ip: "203.0.113.7" };
    await db.$transaction((tx) =>
      writeAuditInAllWorkspaces(tx, ctx, { action: ACTION, resource: "backup", summary: "Backup password changed" }),
    );
    const rows = await db.auditLog.findMany({ where: { action: ACTION, workspaceId: { in: [home.id, other.id] } } });
    expect(rows.find((r) => r.workspaceId === home.id)?.ip).toBe("203.0.113.7");
    const elsewhere = rows.find((r) => r.workspaceId === other.id);
    expect(elsewhere).toBeDefined();
    expect(elsewhere?.ip).toBeNull();
  });
});
