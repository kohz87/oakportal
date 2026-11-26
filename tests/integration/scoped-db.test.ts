import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { makeRole } from "./helpers/make-role";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

async function tenant(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id);
  return { ws, ctx: personCtx("user-" + uniqueSuffix(), ws.id, role.id) };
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

  it("refuses to move a role to another workspace through its workspace relation", async () => {
    const a = await tenant("scope-role-a");
    const b = await tenant("scope-role-b");
    const scopedA = getScopedDb(a.ctx);
    await expect(
      scopedA.role.update({ where: { id: a.ctx.roleId }, data: { workspace: { connect: { id: b.ws.id } } } }),
    ).rejects.toThrow(/workspace/i);
    await expect(
      scopedA.role.create({
        data: { name: "Sneaky " + uniqueSuffix(), description: "x", workspace: { connect: { id: b.ws.id } } },
      }),
    ).rejects.toThrow(/workspace/i);
    const still = await db.role.findUniqueOrThrow({ where: { id: a.ctx.roleId } });
    expect(still.workspaceId).toBe(a.ws.id);
  });
});
