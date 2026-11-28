import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

// mergeContactsAction: a person who may delete contacts merges a duplicate into the master; a person who may only
// update them is refused and both contacts stay live.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { mergeContactsAction } from "@/app/(staff)/contacts/actions/merge-contacts-action";

const workspaces: string[] = [];
let editor: Ctx;
let updaterOnly: Ctx;

async function contact(workspaceId: string, name: string) {
  return db.contact.create({ data: { workspaceId, fullName: name, firstName: name.split(" ")[0], lastName: "Tan" } });
}

beforeAll(async () => {
  const ws = await makeWorkspace("action-merge");
  workspaces.push(ws.id);
  const editorRole = await makeRole(ws.id, [["contacts", "READ"], ["contacts", "UPDATE"], ["contacts", "DELETE"]]);
  const updaterRole = await makeRole(ws.id, [["contacts", "READ"], ["contacts", "UPDATE"]]);
  const editorUser = await makeUser({ name: "Arjun Nair" });
  const updaterUser = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(editorUser.id, ws.id, editorRole.id);
  await makeMembership(updaterUser.id, ws.id, updaterRole.id);
  editor = personCtx(editorUser.id, ws.id, editorRole.id);
  updaterOnly = personCtx(updaterUser.id, ws.id, updaterRole.id);
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("mergeContactsAction", () => {
  it("refuses a person without contacts:delete and leaves both contacts live", async () => {
    const master = await contact(editor.workspaceId, "Mei Ling Tan");
    const dup = await contact(editor.workspaceId, "Mei Lin Tan");
    mocks.requireCtx.mockResolvedValue(updaterOnly);
    const result = await mergeContactsAction({
      masterContactId: master.id,
      sourceContactIds: [dup.id],
      idempotencyKey: "merge-refuse-" + uniqueSuffix(),
      matchingReasons: [],
    });
    expect(result.ok).toBe(false);
    expect((await db.contact.findFirstOrThrow({ where: { id: dup.id } })).deletedAt).toBeNull();
  });

  it("refuses a caller with no session", async () => {
    const master = await contact(editor.workspaceId, "Kopi Tan");
    const dup = await contact(editor.workspaceId, "Kopi Lane Tan");
    mocks.requireCtx.mockRejectedValue(new PermissionError("Sign in to continue."));
    const result = await mergeContactsAction({
      masterContactId: master.id,
      sourceContactIds: [dup.id],
      idempotencyKey: "merge-anon-" + uniqueSuffix(),
      matchingReasons: [],
    });
    expect(result).toMatchObject({ ok: false, error: "Sign in to continue." });
  });

  it("merges the duplicate into the master for a person who may delete contacts", async () => {
    const master = await contact(editor.workspaceId, "Ravi Kumar");
    const dup = await contact(editor.workspaceId, "Ravi Kumaar");
    mocks.requireCtx.mockResolvedValue(editor);
    const result = await mergeContactsAction({
      masterContactId: master.id,
      sourceContactIds: [dup.id],
      idempotencyKey: "merge-happy-" + uniqueSuffix(),
      matchingReasons: ["Same name"],
    });
    expect(result).toMatchObject({ ok: true, masterContactId: master.id });
    expect((await db.contact.findFirstOrThrow({ where: { id: dup.id } })).deletedAt).not.toBeNull();
    expect((await db.contact.findFirstOrThrow({ where: { id: master.id } })).deletedAt).toBeNull();
  });
});
