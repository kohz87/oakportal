import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";

const SMTP_PASS = "not-a-real-password-smtp";
const AI_KEY = "sk-made-up-connector-key";
const M365_SECRET = "m365-secret-made-up-XYZ";
const sendMail = vi.fn();
const verify = vi.fn();
const close = vi.fn();

vi.mock("nodemailer", () => ({
  createTransport: vi.fn(() => ({ verify, sendMail, close })),
}));

// The sample host does not resolve; the host check has its own tests.
vi.mock("@/server/connectors/assert-allowed-host", () => ({ resolveAllowedHost: vi.fn(async (host: string) => host) }));

let db: PrismaClient;
let ws: TestWorkspace;
let ctx: Ctx;
let svc: Record<string, (c: Ctx, input?: unknown) => Promise<unknown>>;
let loadSmtpSettings: (ctx: Ctx) => Promise<{ host: string; pass: string }>;
let resolveForPurpose: (ctx: Ctx, purpose: string) => Promise<string>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  db = await loadTestDb();
  ws = await createTestWorkspace(db, "connectors");
  ctx = makeSystemCtx(ws.workspaceId, "Connector test runner", ["connectors:read", "connectors:create", "connectors:update"]);
  const connectors = await import("@/server/connectors/upsert-connector");
  const dflt = await import("@/server/connectors/set-connector-default");
  const enabled = await import("@/server/connectors/set-connector-enabled");
  const list = await import("@/server/connectors/list-connectors");
  const test = await import("@/server/connectors/test-connector");
  const usage = await import("@/server/connectors/list-connector-usage");
  svc = {
    upsertConnector: connectors.upsertConnector,
    setConnectorDefault: dflt.setConnectorDefault,
    setConnectorEnabled: enabled.setConnectorEnabled,
    listConnectors: list.listConnectors,
    testConnector: test.testConnector,
    listConnectorUsage: usage.listConnectorUsage,
  } as unknown as typeof svc;
  ({ loadSmtpSettings } = (await import("@/lib/mail/load-smtp-settings")) as never);
  const ai = await import("@/lib/ai/get-ai-provider");
  const purpose = await import("@/lib/ai/resolve-purpose-model");
  resolveForPurpose = async (c, p) => {
    const loaded = await ai.getAiProvider(c);
    return purpose.resolvePurposeModel(loaded, p);
  };
  verify.mockResolvedValue(true);
  sendMail.mockResolvedValue({});
});

afterAll(async () => {
  if (ws) await deleteTestWorkspace(db, ws.workspaceId);
  await db.$disconnect();
});

describe("connectors in the database", () => {
  let smtpId = "";
  let aiId = "";

  it("saves SMTP, makes it the default, and loadSmtpSettings reads it back", async () => {
    const saved = (await svc.upsertConnector(ctx, {
      type: "SMTP",
      values: {
        host: "smtp.harbourline.example",
        port: "587",
        secure: false,
        user: "mailer",
        pass: SMTP_PASS,
        fromAddress: "office@harbourline.example",
        fromName: "Harbourline Logistics",
      },
    })) as { id: string };
    smtpId = saved.id;
    await svc.setConnectorDefault(ctx, { connectorId: smtpId });
    const settings = await loadSmtpSettings(ctx);
    expect(settings.host).toBe("smtp.harbourline.example");
    expect(settings.pass).toBe(SMTP_PASS);
  });

  it("keeps the saved SMTP password when the form sends it blank", async () => {
    await svc.upsertConnector(ctx, {
      id: smtpId,
      type: "SMTP",
      values: { host: "smtp.harbourline.example", port: "587", secure: false, user: "mailer", pass: "", fromAddress: "office@harbourline.example" },
    });
    expect((await loadSmtpSettings(ctx)).pass).toBe(SMTP_PASS);
  });

  it("lists connectors without any secret and sets the AI purpose model", async () => {
    const ai = (await svc.upsertConnector(ctx, {
      type: "AI",
      values: {
        provider: "openrouter",
        apiKey: AI_KEY,
        defaultModel: "example/model-a",
        purposeModels: { "bizfile-extraction": "example/model-b" },
      },
    })) as { id: string; modelIds: string[] };
    aiId = ai.id;
    expect(ai.modelIds).toEqual(["example/model-a", "example/model-b"]);
    await svc.setConnectorDefault(ctx, { connectorId: aiId });
    expect(await resolveForPurpose(ctx, "bizfile-extraction")).toBe("example/model-b");
    expect(await resolveForPurpose(ctx, "something-else")).toBe("example/model-a");
    const list = (await svc.listConnectors(ctx)) as { secretsSet: Record<string, boolean> }[];
    expect(JSON.stringify(list)).not.toContain(AI_KEY);
    expect(JSON.stringify(list)).not.toContain(SMTP_PASS);
    expect(list.some((row) => row.secretsSet.apiKey === true)).toBe(true);
  });

  it("keeps only one default per type when the default moves to another connector", async () => {
    const second = (await svc.upsertConnector(ctx, {
      type: "AI",
      values: { provider: "openrouter", apiKey: "sk-made-up-second", defaultModel: "example/model-c", name: "Second OpenRouter key" },
    })) as { id: string; name: string };
    expect(second.name).toBe("Second OpenRouter key");
    await svc.setConnectorDefault(ctx, { connectorId: second.id });
    const aiRows = ((await svc.listConnectors(ctx)) as { id: string; type: string; isDefault: boolean }[]).filter((row) => row.type === "AI");
    expect(aiRows.filter((row) => row.isDefault).map((row) => row.id)).toEqual([second.id]);
    expect(aiRows.length).toBeGreaterThanOrEqual(2);
    await svc.setConnectorDefault(ctx, { connectorId: aiId });
  });

  it("writes a usage row for an AI call with the purpose and tokens, and never the prompt", async () => {
    const { complete } = await import("@/lib/ai/complete");
    const body = { model: "example/model-b", choices: [{ message: { content: "ok" } }], usage: { prompt_tokens: 12, completion_tokens: 3, total_tokens: 15 } };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    try {
      await complete(ctx, { purpose: "bizfile-extraction", messages: [{ role: "user", content: "Kopi Lane secret prompt text" }] });
    } finally {
      vi.unstubAllGlobals();
    }
    const row = await db.connectorUsageLog.findFirstOrThrow({ where: { workspaceId: ws.workspaceId, operation: "bizfile-extraction" } });
    expect(row).toMatchObject({ model: "example/model-b", provider: "openrouter", totalTokens: 15, inputTokens: 12, outputTokens: 3, success: true });
    expect(JSON.stringify(row)).not.toContain("secret prompt");
  });

  it("refuses a blank password when none is saved, and refuses Accounting", async () => {
    await expect(
      svc.upsertConnector(ctx, { type: "SCREENING", values: { baseUrl: "https://screening.example", accountId: "ZZ-1", username: "zz", password: "" } }),
    ).rejects.toThrow("Enter the password.");
    await expect(svc.upsertConnector(ctx, { type: "ACCOUNTING", values: {} })).rejects.toThrow("planned");
  });

  it("records a passed SMTP test with a usage row and no secret", async () => {
    const result = (await svc.testConnector(ctx, { connectorId: smtpId, testRecipient: "staff@harbourline.example" })) as {
      ok: boolean;
      status: string;
    };
    expect(result).toMatchObject({ ok: true, status: "PASSED" });
    const usage = (await svc.listConnectorUsage(ctx, { connectorId: smtpId })) as { operation: string | null; connectorName: string }[];
    expect(usage[0]?.operation).toBe("test");
    expect(usage[0]?.connectorName).toBeTruthy();
  });

  it("switching SMTP off clears its default", async () => {
    await svc.setConnectorEnabled(ctx, { connectorId: smtpId, enabled: false });
    const list = (await svc.listConnectors(ctx)) as { id: string; isDefault: boolean; status: string }[];
    const row = list.find((connector) => connector.id === smtpId);
    expect(row?.status).toBe("DISABLED");
    expect(row?.isDefault).toBe(false);
  });

  it("saves the Microsoft 365 connector: refuses a mailbox switch without a mailbox, keeps the secret blank, shows no secret", async () => {
    const values = { tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: M365_SECRET, sendMail: true };
    await expect(svc.upsertConnector(ctx, { type: "SHAREPOINT", values })).rejects.toMatchObject({ fieldErrors: { mailbox: [expect.any(String)] } });
    const saved = (await svc.upsertConnector(ctx, { type: "SHAREPOINT", values: { ...values, mailbox: "office@firm.example", lookbackDays: "14" } })) as {
      id: string;
      name: string;
      values: Record<string, unknown>;
      secretsSet: Record<string, boolean>;
    };
    expect(saved.name).toBe("Microsoft 365");
    expect(saved.values).toMatchObject({ mailbox: "office@firm.example", sendMail: true, syncMail: false, lookbackDays: 14, siteId: "" });
    expect(saved.secretsSet.clientSecret).toBe(true);
    expect(JSON.stringify(saved)).not.toContain(M365_SECRET);
    // A save with the secret left blank keeps the stored one and can switch a feature off.
    const again = (await svc.upsertConnector(ctx, { id: saved.id, type: "SHAREPOINT", values: { tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: "", mailbox: "office@firm.example" } })) as {
      values: Record<string, unknown>;
      secretsSet: Record<string, boolean>;
    };
    expect(again.secretsSet.clientSecret).toBe(true);
    expect(again.values.sendMail).toBe(false);
    // The clients folder defaults to Clients; a path is tidied, saved and written to the audit entry with the old value.
    expect(again.values.clientsFolder).toBe("Clients");
    const moved = (await svc.upsertConnector(ctx, { id: saved.id, type: "SHAREPOINT", values: { tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: "", mailbox: "office@firm.example", clientsFolder: " /0. ZZ Client Files/ " } })) as { values: Record<string, unknown> };
    expect(moved.values.clientsFolder).toBe("0. ZZ Client Files");
    const entry = await db.auditLog.findFirst({ where: { workspaceId: ws.workspaceId, action: "CONNECTOR_UPDATED", resourceId: saved.id }, orderBy: { at: "desc" } });
    expect(JSON.stringify([entry?.before, entry?.after])).toContain('"clientsFolder":"Clients"');
    expect(JSON.stringify(entry?.after)).toContain('"clientsFolder":"0. ZZ Client Files"');
    await expect(svc.upsertConnector(ctx, { id: saved.id, type: "SHAREPOINT", values: { tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: "", clientsFolder: "Ops/.hidden" } })).rejects.toMatchObject({ fieldErrors: { clientsFolder: [expect.any(String)] } });
    // Moving to another tenant needs the secret typed again.
    await expect(svc.upsertConnector(ctx, { id: saved.id, type: "SHAREPOINT", values: { tenantId: "other-tenant", clientId: "client-made-up", clientSecret: "" } })).rejects.toMatchObject({
      fieldErrors: { clientSecret: [expect.any(String)] },
    });
    // Sign-in is refused on a site that is not on https or localhost, and on a tenant given as a domain name. (Nothing is saved with it on:
    // a connector with sign-in on would take part in every sign-in test running beside this one.)
    const signIn = { tenantId: "11111111-1111-4111-8111-111111111111", clientId: "client-made-up", clientSecret: M365_SECRET, signInEnabled: true };
    vi.stubEnv("APP_URL", "http://10.1.1.199:3100");
    await expect(svc.upsertConnector(ctx, { id: saved.id, type: "SHAREPOINT", values: signIn })).rejects.toMatchObject({ fieldErrors: { signInEnabled: [expect.stringContaining("https")] } });
    vi.stubEnv("APP_URL", "https://staff.firm.example");
    await expect(svc.upsertConnector(ctx, { id: saved.id, type: "SHAREPOINT", values: { ...signIn, tenantId: "firm.onmicrosoft.com" } })).rejects.toMatchObject({ fieldErrors: { tenantId: [expect.any(String)] } });
    vi.unstubAllEnvs();
  });

  it("writes no secret into the audit trail or the test messages", async () => {
    const audit = await db.auditLog.findMany({ where: { workspaceId: ws.workspaceId, resource: "connectors" } });
    expect(audit.length).toBeGreaterThan(0);
    const text = JSON.stringify(audit);
    expect(text).not.toContain(SMTP_PASS);
    expect(text).not.toContain(AI_KEY);
    expect(text).not.toContain(M365_SECRET);
    const rows = await db.connector.findMany({ where: { workspaceId: ws.workspaceId } });
    expect(JSON.stringify(rows.map((row) => row.lastTestMessage))).not.toContain(SMTP_PASS);
  });

  it("refuses a change made by an agent", async () => {
    const agent = { ...ctx, actor: "agent" as const };
    await expect(svc.upsertConnector(agent, { type: "AI", values: { provider: "openrouter", apiKey: "x", defaultModel: "m" } })).rejects.toThrow();
  });
});
