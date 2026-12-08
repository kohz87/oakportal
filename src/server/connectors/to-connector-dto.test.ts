import type { Connector } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { describe, expect, it } from "vitest";
import { toConnectorDto } from "./to-connector-dto";
import { toUsageDto } from "./to-usage-dto";

const SECRET = "sk-made-up-SECRET-value-123";

function rowWith(configEncrypted: string): Connector {
  return {
    id: "conn-1",
    workspaceId: "ws-1",
    type: "AI",
    name: "OpenRouter",
    provider: "openrouter",
    isDefault: true,
    configEncrypted,
    status: "ENABLED",
    calls: 3,
    lastUsedAt: new Date("2026-11-20T02:00:00Z"),
    lastTestedAt: null,
    lastTestStatus: null,
    lastTestMessage: null,
    createdAt: new Date("2026-11-01T00:00:00Z"),
    updatedAt: new Date("2026-11-01T00:00:00Z"),
  } as unknown as Connector;
}

describe("toConnectorDto", () => {
  it("shows a connector saved as 'Microsoft Graph (SharePoint)' as Microsoft 365", () => {
    process.env.ENCRYPTION_KEY = "ab".repeat(32);
    const row = { ...rowWith(encryptText("{}")), type: "SHAREPOINT", provider: "microsoft-graph", name: "Microsoft Graph (SharePoint)" } as Connector;
    const dto = toConnectorDto(row, []);
    expect(dto.name).toBe("Microsoft 365");
    expect(dto.providerLabel).toBe("Microsoft 365");
  });

  it("never returns the secret, only whether one is saved", () => {
    process.env.ENCRYPTION_KEY = "ab".repeat(32);
    const config = JSON.stringify({ provider: "openrouter", apiKey: SECRET, defaultModel: "example/model-a", purposeModels: {} });
    const dto = toConnectorDto(rowWith(encryptText(config)), ["example/model-a"]);
    expect(JSON.stringify(dto)).not.toContain(SECRET);
    expect(dto.secretsSet).toEqual({ apiKey: true });
    expect(dto.values.defaultModel).toBe("example/model-a");
    expect(dto.providerLabel).toBe("OpenRouter");
    expect(dto.lastUsedAt).toBe("2026-11-20T02:00:00.000Z");
    expect(dto.modelIds).toEqual(["example/model-a"]);
  });

  it("shows an empty settings list when the stored value cannot be read", () => {
    process.env.ENCRYPTION_KEY = "ab".repeat(32);
    const dto = toConnectorDto(rowWith("v1:not:valid:data"), []);
    expect(dto.values).toEqual({});
    expect(dto.secretsSet).toEqual({ apiKey: false });
  });
});

describe("toUsageDto", () => {
  it("falls back to a neutral name when the connector is gone", () => {
    const dto = toUsageDto(
      {
        id: "u1",
        connectorId: "gone",
        model: "connection-test",
        provider: "smtp",
        operation: "test",
        success: false,
        totalTokens: 0,
        costCents: 0,
        latencyMs: null,
        errorMessage: "Could not connect.",
        createdAt: new Date("2026-11-21T03:00:00Z"),
      } as never,
      undefined,
    );
    expect(dto.connectorName).toBe("Removed connector");
    expect(dto.connectorType).toBeNull();
  });
});
