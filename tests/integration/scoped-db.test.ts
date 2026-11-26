import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { makeUser } from "./helpers/make-user";
import { makeRole } from "./helpers/make-role";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

async function tenant(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id);
  return { ws, role, ctx: personCtx("user-" + uniqueSuffix(), ws.id, role.id) };
}

function bareConnectorRow(name: string) {
  return { type: "AI" as const, name, provider: "openrouter", configEncrypted: "cipher-test" };
}

function connectorRow(name: string, workspaceId: string) {
  return { workspaceId, type: "AI" as const, name, provider: "openrouter", configEncrypted: "cipher-test" };
}

describe("workspace scoping", () => {
  it("reads only the caller's rows", async () => {
    const a = await tenant("scope-read-a");
    const b = await tenant("scope-read-b");
    const rowB = await db.connector.create({ data: connectorRow("B conn", b.ws.id) });
    const scopedA = getScopedDb(a.ctx);
    const created = await scopedA.connector.create({ data: connectorRow("A conn", a.ws.id) });
    expect(created.workspaceId).toBe(a.ws.id);

    const listed = await scopedA.connector.findMany();
    expect(listed.map((r) => r.id)).toEqual([created.id]);
    expect(await scopedA.connector.count()).toBe(1);
    expect(await scopedA.connector.findFirst({ where: { id: rowB.id } })).toBeNull();
    expect(await scopedA.connector.findUnique({ where: { id: rowB.id } })).toBeNull();
    await expect(scopedA.connector.findFirstOrThrow({ where: { id: rowB.id } })).rejects.toThrow();
  });

  it("cannot update or delete another workspace's row", async () => {
    const a = await tenant("scope-write-a");
    const b = await tenant("scope-write-b");
    const rowB = await db.connector.create({ data: connectorRow("B conn", b.ws.id) });
    const scopedA = getScopedDb(a.ctx);

    await expect(scopedA.connector.update({ where: { id: rowB.id }, data: { name: "hacked" } })).rejects.toThrow();
    expect((await scopedA.connector.updateMany({ where: { id: rowB.id }, data: { name: "hacked" } })).count).toBe(0);
    await expect(scopedA.connector.delete({ where: { id: rowB.id } })).rejects.toThrow();
    expect((await scopedA.connector.deleteMany({ where: { id: rowB.id } })).count).toBe(0);

    const still = await db.connector.findUniqueOrThrow({ where: { id: rowB.id } });
    expect(still.name).toBe("B conn");
    expect(still.workspaceId).toBe(b.ws.id);
  });

  it("refuses to create a row in another workspace", async () => {
    const a = await tenant("scope-create-a");
    const b = await tenant("scope-create-b");
    const scopedA = getScopedDb(a.ctx);
    await expect(
      scopedA.connector.create({ data: connectorRow("sneaky", b.ws.id) }),
    ).rejects.toThrow(/workspace/i);
    expect(await db.connector.count({ where: { workspaceId: b.ws.id } })).toBe(0);
  });

  it("upsert never touches another workspace's row", async () => {
    const a = await tenant("scope-upsert-a");
    const b = await tenant("scope-upsert-b");
    const rowB = await db.connector.create({ data: connectorRow("B conn", b.ws.id) });
    const scopedA = getScopedDb(a.ctx);
    await scopedA.connector.upsert({
      where: { id: rowB.id },
      create: connectorRow("upserted", a.ws.id),
      update: { name: "hacked" },
    });
    expect((await db.connector.findUniqueOrThrow({ where: { id: rowB.id } })).name).toBe("B conn");
    expect(await db.connector.count({ where: { workspaceId: a.ws.id } })).toBe(1);
  });

  it("bulk-writes only the caller's rows", async () => {
    const a = await tenant("scope-bulk-a");
    const b = await tenant("scope-bulk-b");
    const rowB = await db.connector.create({ data: connectorRow("B conn", b.ws.id) });
    const scopedA = getScopedDb(a.ctx);
    const made = await scopedA.connector.createMany({ data: [connectorRow("m1", a.ws.id), connectorRow("m2", a.ws.id)] });
    expect(made.count).toBe(2);
    expect(await db.connector.count({ where: { workspaceId: a.ws.id } })).toBe(2);

    expect((await scopedA.connector.updateMany({ data: { name: "A renamed" } })).count).toBe(2);
    expect((await scopedA.connector.deleteMany({})).count).toBe(2);
    expect(await db.connector.findUnique({ where: { id: rowB.id } })).not.toBeNull();
  });

  it("adds workspaceId when the caller leaves it out on create, createMany and upsert", async () => {
    const a = await tenant("scope-inject");
    const scopedA = getScopedDb(a.ctx);
    const one = await scopedA.connector.create({ data: bareConnectorRow("solo") as never });
    expect(one.workspaceId).toBe(a.ws.id);
    const many = await scopedA.connector.createMany({
      data: [bareConnectorRow("m1"), bareConnectorRow("m2")] as never,
    });
    expect(many.count).toBe(2);
    const up = await scopedA.connector.upsert({
      where: { id: "missing-" + uniqueSuffix() },
      create: bareConnectorRow("up") as never,
      update: { name: "x" },
    });
    expect(up.workspaceId).toBe(a.ws.id);
    expect(await db.connector.count({ where: { workspaceId: a.ws.id } })).toBe(4);
  });

  it("throws for a model that is not a business model", async () => {
    const a = await tenant("scope-identity");
    const scopedA = getScopedDb(a.ctx) as unknown as Record<string, { findMany: () => Promise<unknown> }>;
    await expect(scopedA.user.findMany()).rejects.toThrow(/not a workspace business model/i);
    await expect(scopedA.session.findMany()).rejects.toThrow(/not a workspace business model/i);
    await expect(scopedA.workspace.findMany()).rejects.toThrow(/not a workspace business model/i);
  });

  it("rejects nested writes that point at another workspace", async () => {
    const a = await tenant("scope-nested-a");
    const b = await tenant("scope-nested-b");
    const scopedA = getScopedDb(a.ctx);
    await expect(
      scopedA.role.update({
        where: { id: a.role.id },
        data: { workspace: { update: { name: "hijacked" } } },
      }),
    ).rejects.toThrow(/nested|workspace/i);
    await expect(
      scopedA.role.update({
        where: { id: a.role.id },
        data: { permissions: { create: { resource: "x", action: "READ" } } },
      }),
    ).rejects.toThrow(/nested/i);
    expect((await db.workspace.findUniqueOrThrow({ where: { id: b.ws.id } })).name).not.toBe("hijacked");
  });

  it("rejects include of relations", async () => {
    const a = await tenant("scope-include");
    const scopedA = getScopedDb(a.ctx);
    await expect(scopedA.role.findMany({ include: { workspace: true } })).rejects.toThrow(/relation/i);
    await expect(scopedA.role.findMany({ select: { id: true, permissions: { select: { id: true } } } })).rejects.toThrow(/relation/i);
  });

  it("scopes a client from $transaction the same way", async () => {
    const a = await tenant("scope-tx-a");
    const b = await tenant("scope-tx-b");
    const rowB = await db.connector.create({ data: connectorRow("B conn", b.ws.id) });
    const scopedA = getScopedDb(a.ctx);
    await scopedA.$transaction(async (tx) => {
      const created = await tx.connector.create({ data: bareConnectorRow("tx solo") as never });
      expect(created.workspaceId).toBe(a.ws.id);
      expect(await tx.connector.findFirst({ where: { id: rowB.id } })).toBeNull();
      expect((await tx.connector.updateMany({ where: { id: rowB.id }, data: { name: "hacked" } })).count).toBe(0);
      expect((await tx.connector.deleteMany({ where: { id: rowB.id } })).count).toBe(0);
    });
    await expect(
      scopedA.$transaction(async (tx) => {
        await tx.connector.create({ data: connectorRow("sneaky", b.ws.id) });
      }),
    ).rejects.toThrow(/workspace/i);
    expect((await db.connector.findUniqueOrThrow({ where: { id: rowB.id } })).name).toBe("B conn");
    expect(await db.connector.count({ where: { workspaceId: a.ws.id } })).toBe(1);
    expect(await db.connector.count({ where: { workspaceId: b.ws.id } })).toBe(1);
  });

  it("keeps AuditLog append-only", async () => {
    const a = await tenant("scope-audit");
    const scopedA = getScopedDb(a.ctx);
    const auditData = {
      workspaceId: a.ws.id,
      actorType: "PERSON" as const,
      actorName: "Mei Ling Tan",
      channel: "PORTAL" as const,
      action: "CREATE",
      resource: "companies",
      summary: "Created Kopi Lane Holdings",
      after: { name: "Kopi Lane Holdings", nested: { create: true } },
    };
    const row = await scopedA.auditLog.create({ data: auditData });
    await expect(scopedA.auditLog.update({ where: { id: row.id }, data: { summary: "x" } })).rejects.toThrow(/append-only/i);
    await expect(scopedA.auditLog.updateMany({ data: { summary: "x" } })).rejects.toThrow(/append-only/i);
    await expect(scopedA.auditLog.delete({ where: { id: row.id } })).rejects.toThrow(/append-only/i);
    await expect(scopedA.auditLog.deleteMany({})).rejects.toThrow(/append-only/i);
    await expect(
      scopedA.auditLog.upsert({ where: { id: row.id }, create: auditData, update: { summary: "x" } }),
    ).rejects.toThrow(/append-only/i);
    expect((await db.auditLog.findUniqueOrThrow({ where: { id: row.id } })).summary).toBe("Created Kopi Lane Holdings");
  });

  it("leaves passwordHash out of a plain user query", async () => {
    const user = await makeUser({});
    const plain = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect("passwordHash" in plain).toBe(false);
    const explicit = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
    expect(typeof explicit.passwordHash).toBe("string");
  });

  it("refuses to move a role to another workspace through its workspace relation", async () => {
    const a = await tenant("scope-role-a");
    const b = await tenant("scope-role-b");
    const scopedA = getScopedDb(a.ctx);
    await expect(
      scopedA.role.update({ where: { id: a.role.id }, data: { workspace: { connect: { id: b.ws.id } } } }),
    ).rejects.toThrow(/workspace/i);
    await expect(
      scopedA.role.create({
        data: { name: "Sneaky " + uniqueSuffix(), description: "x", workspace: { connect: { id: b.ws.id } } },
      }),
    ).rejects.toThrow(/workspace/i);
    const still = await db.role.findUniqueOrThrow({ where: { id: a.role.id } });
    expect(still.workspaceId).toBe(a.ws.id);
  });
});
