import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { continueConversation } from "@/server/assistant/continue-conversation";
import { deleteConversation } from "@/server/assistant/delete-conversation";
import { getConversation } from "@/server/assistant/get-conversation";
import { listConversations } from "@/server/assistant/list-conversations";
import { renameConversation } from "@/server/assistant/rename-conversation";
import { saveConversation } from "@/server/assistant/save-conversation";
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

const msgs = [
  { role: "user" as const, content: "Look up the director of Harbourline Logistics" },
  { role: "tool" as const, toolName: "get_officer", content: "Mei Ling Tan, S1234567D" },
];

describe("saved conversations", () => {
  it("saves with masking, lists only own, and audits", async () => {
    const { id } = await saveConversation(mei, { title: "Harbourline S1234567D", messages: msgs });
    const open = await getConversation(mei, { id });
    expect(JSON.stringify(open)).not.toContain("S1234567D");
    expect(open.messages[1]?.content).toContain("S••••567D");
    expect(open.title).toContain("S••••567D");
    await saveConversation(admin, { title: "Daniel's", messages: [msgs[0]!] });
    const mine = await listConversations(mei);
    expect(mine.map((c) => c.id)).toEqual([id]);
    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "CONVERSATION_SAVED", resourceId: id } });
    expect(audit).not.toBeNull();
    expect(audit?.summary).not.toContain("S1234567D");
  });

  it("does not let another person open, rename, continue or delete it", async () => {
    const { id } = await saveConversation(mei, { title: "Private", messages: [msgs[0]!] });
    await expect(getConversation(admin, { id })).rejects.toThrow("not found");
    await expect(renameConversation(admin, { id, title: "x" })).rejects.toThrow();
    await expect(continueConversation(admin, { id, messages: [msgs[0]!] })).rejects.toThrow();
    await expect(deleteConversation(admin, { id })).rejects.toThrow();
    expect((await getConversation(mei, { id })).title).toBe("Private");
  });

  it("renames, continues (masked) and deletes with an audit entry", async () => {
    const { id } = await saveConversation(mei, { title: "Old", messages: [msgs[0]!] });
    await renameConversation(mei, { id, title: "New title" });
    const after = await continueConversation(mei, { id, messages: [{ role: "user", content: "NRIC S7654321A" }] });
    expect(after.messageCount).toBe(2);
    const open = await getConversation(mei, { id });
    expect(open.title).toBe("New title");
    expect(open.messages[1]?.content).toBe("NRIC S••••321A");
    await deleteConversation(mei, { id });
    await expect(getConversation(mei, { id })).rejects.toThrow();
    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "CONVERSATION_DELETED", resourceId: id } });
    expect(audit).not.toBeNull();
  });

  it("refuses system and agent contexts", async () => {
    await expect(listConversations({ ...mei, actor: "agent" })).rejects.toThrow();
  });
});
