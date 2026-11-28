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

// saveConnectorAction: a person who may create connectors saves an SMTP connector and its password is stored
// encrypted; a reader is refused and no connector is written.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { saveConnectorAction } from "@/app/(staff)/setup/connectors/actions/save-connector-action";

const PASS = "smtp-pass-made-up-harbourline";
const workspaces: string[] = [];
let editor: Ctx;
let reader: Ctx;
const none = {} as never;

function smtpForm(): FormData {
  const data = new FormData();
  const fields: Record<string, string> = {
    type: "SMTP",
    name: "Harbourline mail",
    host: "smtp.harbourline.example",
    port: "587",
    user: "mailer",
    pass: PASS,
    fromAddress: "office@harbourline.example",
    fromName: "Harbourline Logistics",
  };
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeAll(async () => {
  const ws = await makeWorkspace("action-connectors");
  workspaces.push(ws.id);
  const editorRole = await makeRole(ws.id, [["connectors", "READ"], ["connectors", "CREATE"], ["connectors", "UPDATE"]]);
  const readerRole = await makeRole(ws.id, [["connectors", "READ"]]);
  const editorUser = await makeUser({ name: "Arjun Nair" });
  const readerUser = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(editorUser.id, ws.id, editorRole.id);
  await makeMembership(readerUser.id, ws.id, readerRole.id);
  editor = personCtx(editorUser.id, ws.id, editorRole.id);
  reader = personCtx(readerUser.id, ws.id, readerRole.id);
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("saveConnectorAction", () => {
  it("refuses a reader and writes no connector", async () => {
    mocks.requireCtx.mockResolvedValue(reader);
    const result = await saveConnectorAction(none, smtpForm());
    expect(result.ok).toBe(false);
    expect(await db.connector.count({ where: { workspaceId: reader.workspaceId, type: "SMTP" } })).toBe(0);
  });

  it("refuses a caller with no session", async () => {
    mocks.requireCtx.mockRejectedValue(new PermissionError("Sign in to continue."));
    const result = await saveConnectorAction(none, smtpForm());
    expect(result).toMatchObject({ ok: false, error: "Sign in to continue." });
  });

  it("saves the SMTP connector for an editor and keeps the password out of the row in clear", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    const result = await saveConnectorAction(none, smtpForm());
    expect(result.ok).toBe(true);
    const connectorId = (result as { connectorId: string }).connectorId;
    const row = await db.connector.findFirstOrThrow({ where: { id: connectorId, workspaceId: editor.workspaceId } });
    expect(row.type).toBe("SMTP");
    expect(JSON.stringify(row)).not.toContain(PASS);
  });
});
