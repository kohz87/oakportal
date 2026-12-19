import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { getAiProvider } from "@/lib/ai/get-ai-provider";
import { upsertConnector } from "@/server/connectors/upsert-connector";
import { getVaultAiState } from "@/server/vault/get-vault-ai-state";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// No network: the provider is a mock, and the test checks it is never called.
const mocks = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("@/lib/ai/openrouter-provider", () => ({
  createOpenRouterProvider: () => ({ id: "openrouter", complete: mocks.complete }),
}));

// Made-up settings; the keys are never sent anywhere.
const AI_VALUES = { provider: "openrouter", apiKey: "sk-zz-made-up-key", defaultModel: "openai/zz-made-up-model", purposeModels: {} };
const SMTP_VALUES = {
  name: "ZZ UX TEST mail",
  host: "smtp.example.test",
  port: 587,
  secure: false,
  user: "zz-mailer",
  pass: "zz-made-up-pass",
  fromAddress: "office@example.test",
  fromName: "ZZ UX TEST Office",
};

let ctx: Ctx;
let workspaceId: string;
let firstAi: string;
let secondAi: string;

async function setStatus(id: string, status: "ENABLED" | "DISABLED") {
  await db.connector.update({ where: { id }, data: { status } });
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  const staff = await makeVaultUser("connector-first-default", [
    ["connectors", "READ"],
    ["connectors", "CREATE"],
    ["connectors", "UPDATE"],
    ["vault", "READ"],
  ]);
  ctx = staff.ctx;
  workspaceId = staff.workspaceId;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("the first AI connector becomes the default", () => {
  it("makes the first AI connector the default and says so in the audit entry", async () => {
    const saved = await upsertConnector(ctx, { type: "AI", values: AI_VALUES });
    firstAi = saved.id;
    expect(saved.isDefault).toBe(true);
    const row = await db.connector.findFirstOrThrow({ where: { id: firstAi, workspaceId } });
    expect(row.isDefault).toBe(true);
    const audit = await db.auditLog.findFirstOrThrow({
      where: { workspaceId, resource: "connectors", resourceId: firstAi, action: "CONNECTOR_CREATED" },
    });
    expect(audit.summary.endsWith("(default)")).toBe(true);
  });

  it("does not make a second AI connector the default", async () => {
    const saved = await upsertConnector(ctx, { type: "AI", values: AI_VALUES });
    secondAi = saved.id;
    expect(saved.isDefault).toBe(false);
    const row = await db.connector.findFirstOrThrow({ where: { id: secondAi, workspaceId } });
    expect(row.isDefault).toBe(false);
  });

  it("uses the only enabled AI connector when it is not the default", async () => {
    await db.connector.update({ where: { id: firstAi }, data: { isDefault: false } });
    await setStatus(secondAi, "DISABLED");
    const loaded = await getAiProvider(ctx);
    expect(loaded.connectorId).toBe(firstAi);
    expect(await getVaultAiState(ctx)).toBe("ready");
  });

  it("refuses to choose when two AI connectors are enabled and none is the default", async () => {
    await setStatus(secondAi, "ENABLED");
    await expect(getAiProvider(ctx)).rejects.toMatchObject({ code: "AI_NEEDS_DEFAULT" });
    expect(await getVaultAiState(ctx)).toBe("needsDefault");
  });

  it("uses the default when two AI connectors are enabled and one is the default", async () => {
    await db.connector.update({ where: { id: secondAi }, data: { isDefault: true } });
    const loaded = await getAiProvider(ctx);
    expect(loaded.connectorId).toBe(secondAi);
    expect(await getVaultAiState(ctx)).toBe("ready");
  });

  it("says no AI connector is set up when none is enabled", async () => {
    await setStatus(firstAi, "DISABLED");
    await setStatus(secondAi, "DISABLED");
    await expect(getAiProvider(ctx)).rejects.toMatchObject({ code: "AI_NOT_SET_UP" });
    expect(await getVaultAiState(ctx)).toBe("none");
  });

  it("does not make a first SMTP connector the default, so saving one never starts sending mail", async () => {
    const saved = await upsertConnector(ctx, { type: "SMTP", values: SMTP_VALUES });
    expect(saved.isDefault).toBe(false);
    const row = await db.connector.findFirstOrThrow({ where: { id: saved.id, workspaceId } });
    expect(row.isDefault).toBe(false);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId, resourceId: saved.id, action: "CONNECTOR_CREATED" } });
    expect(audit.summary.endsWith("(default)")).toBe(false);
  });

  it("never calls the AI provider", () => {
    expect(mocks.complete).not.toHaveBeenCalled();
  });
});
