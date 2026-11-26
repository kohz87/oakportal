import { describe, expect, it } from "vitest";
import { buildConnectorConfig } from "../../scripts/migration/migrate/rules/build-connector-config";
import { connectorTarget } from "../../scripts/migration/migrate/rules/connector-target";
import { letterheadImageKey } from "../../scripts/migration/migrate/rules/letterhead-image-key";

describe("connectorTarget", () => {
  it("maps the providers Oakportal has and refuses the rest", () => {
    expect(connectorTarget("OPENROUTER")).toEqual({ type: "AI", provider: "openrouter" });
    expect(connectorTarget("SHAREPOINT")).toEqual({ type: "SHAREPOINT", provider: "microsoft-graph" });
    for (const provider of ["GOOGLE", "MISTRAL", "ONEDRIVE", null]) expect(connectorTarget(provider)).toBeNull();
  });
});

describe("buildConnectorConfig", () => {
  const ai = { type: "AI", provider: "anthropic" } as const;

  it("builds an AI config that fits Oakportal's form, taking the default model from settings or the first model", () => {
    expect(buildConnectorConfig(ai, { apiKey: "k" }, { defaultModel: "m1" }, ["m2"])).toMatchObject({ provider: "anthropic", apiKey: "k", defaultModel: "m1" });
    expect(buildConnectorConfig(ai, { apiKey: "k" }, null, ["m2"])).toMatchObject({ defaultModel: "m2" });
  });

  it("refuses an AI connector with no key or no model", () => {
    expect(buildConnectorConfig(ai, { apiKey: "k" }, null, [])).toBeNull();
    expect(buildConnectorConfig(ai, {}, { defaultModel: "m" }, [])).toBeNull();
  });

  it("builds SharePoint settings and refuses incomplete ones", () => {
    const sp = { type: "SHAREPOINT", provider: "microsoft-graph" } as const;
    const full = { tenantId: "t", clientId: "c", clientSecret: "s", siteId: "site" };
    expect(buildConnectorConfig(sp, full, null, [])).toMatchObject({ clientSecret: "s", driveId: "" });
    expect(buildConnectorConfig(sp, { ...full, siteId: "" }, null, [])).toBeNull();
  });
});

describe("letterheadImageKey", () => {
  it("reads Oakcloud's own storage addresses and plain keys", () => {
    expect(letterheadImageKey("/api/storage/t1%2Fbranding%2Flogo.png")).toBe("t1/branding/logo.png");
    expect(letterheadImageKey("t1/branding/logo.png")).toBe("t1/branding/logo.png");
  });

  it("refuses external addresses and anything that could leave the uploads folder", () => {
    for (const bad of ["https://cdn.example/logo.png", "//cdn.example/x.png", "../secret.png", "a/../b.png", "", null, undefined]) {
      expect(letterheadImageKey(bad)).toBeNull();
    }
  });
});
