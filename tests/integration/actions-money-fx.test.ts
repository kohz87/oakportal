import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { createManualRate } from "@/server/fx/create-manual-rate";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The manual exchange-rate server actions: a person who may create and delete rates saves and removes one, and a
// viewer or a signed-out caller gets a form error and changes nothing.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createManualRateAction } from "@/app/(staff)/money/fx/actions/create-manual-rate-action";
import { deleteManualRateAction } from "@/app/(staff)/money/fx/actions/delete-manual-rate-action";

const workspaces: string[] = [];
let editor: Ctx;
let viewer: Ctx;
const none = {} as never;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeAll(async () => {
  const ws = await makeWorkspace("action-fx");
  workspaces.push(ws.id);
  const editorRole = await makeRole(ws.id, [["fx", "READ"], ["fx", "CREATE"], ["fx", "DELETE"]]);
  const viewerRole = await makeRole(ws.id, [["fx", "READ"]]);
  const editorUser = await makeUser({ name: "Arjun Nair" });
  const viewerUser = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(editorUser.id, ws.id, editorRole.id);
  await makeMembership(viewerUser.id, ws.id, viewerRole.id);
  editor = personCtx(editorUser.id, ws.id, editorRole.id);
  viewer = personCtx(viewerUser.id, ws.id, viewerRole.id);
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("createManualRateAction", () => {
  it("refuses a viewer and saves nothing", async () => {
    mocks.requireCtx.mockResolvedValue(viewer);
    const result = await createManualRateAction(none, form({ sourceCurrency: "JPY", rate: "0.0118", rateDate: "2026-11-20" }));
    expect(result.ok).toBe(false);
    expect(result).toHaveProperty("error");
    expect(await db.exchangeRate.count({ where: { workspaceId: viewer.workspaceId, sourceCurrency: "JPY" } })).toBe(0);
  });

  it("refuses a caller with no session", async () => {
    mocks.requireCtx.mockRejectedValue(new PermissionError("Sign in to continue."));
    const result = await createManualRateAction(none, form({ sourceCurrency: "JPY", rate: "0.0118", rateDate: "2026-11-20" }));
    expect(result).toMatchObject({ ok: false, error: "Sign in to continue." });
  });

  it("saves a manual rate for an editor", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    const result = await createManualRateAction(none, form({ sourceCurrency: "USD", rate: "1.30", rateDate: "2026-11-20", reason: "Bank quote" }));
    expect(result).toEqual({ ok: true });
    const row = await db.exchangeRate.findFirst({ where: { workspaceId: editor.workspaceId, sourceCurrency: "USD", rateType: "MANUAL_RATE" } });
    expect(row).not.toBeNull();
  });
});

describe("deleteManualRateAction", () => {
  it("refuses a viewer and keeps the rate", async () => {
    const rate = await createManualRate(editor, { sourceCurrency: "EUR", rate: "1.5", rateDate: "2026-11-20" });
    mocks.requireCtx.mockResolvedValue(viewer);
    const result = await deleteManualRateAction(none, form({ rateId: rate.id }));
    expect(result.ok).toBe(false);
    expect(await db.exchangeRate.count({ where: { id: rate.id } })).toBe(1);
  });

  it("deletes a manual rate for an editor", async () => {
    const rate = await createManualRate(editor, { sourceCurrency: "GBP", rate: "1.7", rateDate: "2026-11-20" });
    mocks.requireCtx.mockResolvedValue(editor);
    expect(await deleteManualRateAction(none, form({ rateId: rate.id }))).toEqual({ ok: true });
    expect(await db.exchangeRate.count({ where: { id: rate.id } })).toBe(0);
  });
});
