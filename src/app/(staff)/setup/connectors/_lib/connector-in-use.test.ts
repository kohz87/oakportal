import { describe, expect, it } from "vitest";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { connectorInUse } from "./connector-in-use";

// Made-up connectors; only the id, status and default flag matter here.
function dto(id: string, status: ConnectorDto["status"], isDefault: boolean): ConnectorDto {
  return {
    id,
    type: "AI",
    name: "ZZ UX TEST " + id,
    provider: "openrouter",
    providerLabel: "OpenRouter",
    isDefault,
    status,
    calls: 0,
    lastUsedAt: null,
    lastTestedAt: null,
    lastTestStatus: null,
    lastTestMessage: null,
    values: {},
    secretsSet: {},
    modelIds: [],
  };
}

describe("connectorInUse", () => {
  it("uses the one enabled connector even when it is not the default", () => {
    expect(connectorInUse([dto("zz-one", "ENABLED", false)])).toEqual({ inUseId: "zz-one", needsDefault: false });
  });

  it("ignores a disabled connector", () => {
    expect(connectorInUse([dto("zz-off", "DISABLED", true), dto("zz-on", "ENABLED", false)])).toEqual({ inUseId: "zz-on", needsDefault: false });
  });

  it("uses nothing and asks for a default when two are enabled and none is the default", () => {
    expect(connectorInUse([dto("zz-one", "ENABLED", false), dto("zz-two", "ENABLED", false)])).toEqual({ inUseId: null, needsDefault: true });
  });

  it("uses the default when two are enabled and one is the default", () => {
    expect(connectorInUse([dto("zz-one", "ENABLED", false), dto("zz-two", "ENABLED", true)])).toEqual({ inUseId: "zz-two", needsDefault: false });
  });

  it("uses nothing and asks for nothing when no connector is enabled", () => {
    expect(connectorInUse([])).toEqual({ inUseId: null, needsDefault: false });
    expect(connectorInUse([dto("zz-off", "DISABLED", false)])).toEqual({ inUseId: null, needsDefault: false });
  });
});
