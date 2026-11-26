import type { Client } from "pg";
import { oakcloudEncrypt } from "../lib/oakcloud-encrypt";
import { readFixtureSourceKey } from "../lib/fixture-source-key";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";
import { writeFixtureUpload } from "../lib/write-fixture-upload";

// A 1 x 1 PNG, the made-up letterhead logo.
const TINY_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

/**
 * Connectors with secrets encrypted under the fixture's made-up source key, their models and usage, one connector of another
 * tenant, one deleted connector, one shared connector, one with no Oakportal equivalent, the letterhead and a SharePoint folder.
 */
export async function seedSetupConnectors(client: Client): Promise<void> {
  const key = await readFixtureSourceKey();
  const seal = (value: Record<string, unknown>): string => oakcloudEncrypt(JSON.stringify(value), key);
  const base = { settings: null, isEnabled: true, isDefault: false, callCount: 0, lastUsedAt: null, lastTestedAt: null, lastTestResult: null, createdAt: NOW, updatedAt: NOW, deletedAt: null };

  await insertRows(client, "connectors", [
    { ...base, id: fxid("conn", 1), workspaceId: TENANT_ID, name: "OpenRouter (fixture)", type: "AI_PROVIDER", provider: "OPENROUTER", credentials: seal({ apiKey: "sk-or-fixture-madeup-0001" }), settings: { defaultModel: "fixture/model-small" }, isDefault: true, callCount: 12, lastTestedAt: NOW, lastTestResult: "success" },
    { ...base, id: fxid("conn", 2), workspaceId: TENANT_ID, name: "SharePoint (fixture)", type: "STORAGE", provider: "SHAREPOINT", credentials: seal({ tenantId: "00000000-0000-0000-0000-000000000001", clientId: "fixture-client-id", clientSecret: "fixture-client-secret-0002", siteId: "fixture.sharepoint.example,site-1", driveId: "drive-fixture-1" }), lastTestedAt: NOW, lastTestResult: "failed: timeout" },
    { ...base, id: fxid("conn", 3), workspaceId: TENANT_ID, name: "Anthropic (deleted, fixture)", type: "AI_PROVIDER", provider: "ANTHROPIC", credentials: seal({ apiKey: "sk-ant-fixture-madeup-0003" }), deletedAt: NOW, isEnabled: false },
    { ...base, id: fxid("conn", 4), workspaceId: TENANT_ID, name: "Google (no Oakportal connector, fixture)", type: "AI_PROVIDER", provider: "GOOGLE", credentials: seal({ apiKey: "fixture-google-0004" }) },
    { ...base, id: fxid("conn", 5), workspaceId: "fx_tenant_02", name: "OpenRouter of another tenant (fixture)", type: "AI_PROVIDER", provider: "OPENROUTER", credentials: seal({ apiKey: "sk-or-other-tenant-0005" }), settings: { defaultModel: "fixture/other" } },
    { ...base, id: fxid("conn", 6), workspaceId: null, name: "Shared OpenAI (fixture)", type: "AI_PROVIDER", provider: "OPENAI", credentials: seal({ apiKey: "sk-fixture-shared-0006" }) },
  ]);

  await insertRows(client, "connector_model_configs", [
    { id: fxid("cmc", 1), connectorId: fxid("conn", 1), modelId: "fixture/model-small", isEnabled: true, createdAt: NOW, updatedAt: NOW },
    { id: fxid("cmc", 2), connectorId: fxid("conn", 1), modelId: "fixture/model-large", isEnabled: true, createdAt: NOW, updatedAt: NOW },
    { id: fxid("cmc", 3), connectorId: fxid("conn", 5), modelId: "fixture/other", isEnabled: true, createdAt: NOW, updatedAt: NOW },
  ]);
  await insertRows(client, "connector_usage_logs", [
    { id: fxid("cul", 1), connectorId: fxid("conn", 1), workspaceId: TENANT_ID, userId: fxid("user", 2), model: "fixture/model-small", provider: "OPENROUTER", inputTokens: 120, outputTokens: 40, totalTokens: 160, costCents: 1, latencyMs: 800, operation: "extract", success: true, errorMessage: null, metadata: {}, createdAt: NOW },
    { id: fxid("cul", 2), connectorId: fxid("conn", 5), workspaceId: "fx_tenant_02", userId: null, model: "fixture/other", provider: "OPENROUTER", inputTokens: 1, outputTokens: 1, totalTokens: 2, costCents: 0, latencyMs: 10, operation: "extract", success: true, errorMessage: null, metadata: {}, createdAt: NOW },
  ]);

  const logoKey = `${TENANT_ID}/branding/logo.png`;
  await writeFixtureUpload(logoKey, TINY_PNG);
  await insertRows(client, "tenant_letterheads", [{
    id: fxid("lh", 1), tenant_id: TENANT_ID, header_html: "<p>Juniper Corporate Services (fixture)</p>", footer_html: "<p>Made-up footer</p>",
    header_image_url: "https://images.fixture.example/header.png", footer_image_url: null,
    logo_url: `/api/storage/${encodeURIComponent(logoKey)}`, page_margins: { top: 25, left: 20, right: 20, bottom: 25 },
    is_enabled: true, created_at: NOW, updated_at: NOW,
  }]);

  await insertRows(client, "company_sharepoint_folders", [{
    id: fxid("csf", 1), tenant_id: TENANT_ID, company_id: fxid("co", 1), connector_id: fxid("conn", 2), drive_id: "drive-fixture-1",
    folder_item_id: "folder-kopi-lane", folder_name: "Kopi Lane Holdings", folder_web_url: "https://fixture.sharepoint.example/Kopi-Lane",
    last_verified_at: NOW, verified_by_id: fxid("user", 2), created_at: NOW, updated_at: NOW,
  }]);
}
