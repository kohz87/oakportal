import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { deleteConversation } from "@/server/assistant/delete-conversation";
import { getConversation } from "@/server/assistant/get-conversation";
import { listConversations } from "@/server/assistant/list-conversations";
import { renameConversation } from "@/server/assistant/rename-conversation";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

let workspaceId = "";
let mei: Ctx;
let admin: Ctx;

beforeAll(async () => {
  const vault = await makeVaultUser("saved-conv", [["users", "READ"]]);
  workspaceId = vault.workspaceId;
  mei = vault.ctx;
  const other = await makeUser({ name: "Daniel Lim" });
  await makeMembership(other.id, workspaceId, mei.roleId as string);
  admin = personCtx(other.id, workspaceId, mei.roleId as string);
});

afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

// Conversations are no longer started in the app (the assistant chat is off), so rows are made here as they were saved earlier.
async function seed(ctx: Ctx, title: string, messages: typeof msgs): Promise<{ id: string }> {
  return db.savedConversation.create({
    data: { workspaceId, ownerId: ctx.userId as string, title, messages, messageCount: messages.length },
    select: { id: true },
  });
}

const msgs = [
  { role: "user" as const, content: "Look up the director of Harbourline Logistics" },
  { role: "tool" as const, toolName: "get_officer", content: "Mei Ling Tan, S••••567D" },
];

describe("saved conversations", () => {
  it("lists only your own, and opens one", async () => {
    const { id } = await seed(mei, "Harbourline", msgs);
    await seed(admin, "Daniel's", [msgs[0]!]);
    expect((await listConversations(mei)).map((c) => c.id)).toEqual([id]);
    const open = await getConversation(mei, { id });
    expect(open.messages).toHaveLength(2);
    expect(open.messages[1]?.content).toContain("S••••567D");
  });

  it("does not let another person open, rename or delete it", async () => {
    const { id } = await seed(mei, "Private", [msgs[0]!]);
    await expect(getConversation(admin, { id })).rejects.toThrow("not found");
    await expect(renameConversation(admin, { id, title: "x" })).rejects.toThrow();
    await expect(deleteConversation(admin, { id })).rejects.toThrow();
    expect((await getConversation(mei, { id })).title).toBe("Private");
  });

  it("renames (masked) and deletes with an audit entry", async () => {
    const { id } = await seed(mei, "Old", [msgs[0]!]);
    await renameConversation(mei, { id, title: "New title S7654321A" });
    const open = await getConversation(mei, { id });
    expect(open.title).toBe("New title S••••321A");
    await deleteConversation(mei, { id });
    await expect(getConversation(mei, { id })).rejects.toThrow();
    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "CONVERSATION_DELETED", resourceId: id } });
    expect(audit).not.toBeNull();
  });

  it("refuses system and agent contexts", async () => {
    await expect(listConversations({ ...mei, actor: "agent" })).rejects.toThrow();
  });
});
