import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { ConnectorGroupRow } from "./ConnectorGroupRow";

vi.mock("./ConnectorTestButton", () => ({ ConnectorTestButton: () => <button>Test</button> }));
vi.mock("./ConnectorStatusPill", () => ({ ConnectorStatusPill: () => null }));

const connector: ConnectorDto = {
  id: "zz-connector-1",
  type: "SHAREPOINT",
  name: "ZZ Test Microsoft 365",
  provider: "microsoft-graph",
  providerLabel: "Microsoft 365",
  isDefault: false,
  status: "ENABLED",
  calls: 0,
  lastUsedAt: null,
  lastTestedAt: null,
  lastTestStatus: null,
  lastTestMessage: null,
  values: {},
  secretsSet: {},
  modelIds: [],
};

describe("ConnectorGroupRow", () => {
  it("shows the read-only line on an enabled row, before the Test button", () => {
    const html = renderToStaticMarkup(<table><tbody><ConnectorGroupRow connector={connector} /></tbody></table>);
    expect(html).toContain("Read-only check");
    expect(html).toContain("Test");
    expect(html.indexOf("Read-only check")).toBeLessThan(html.indexOf("<button>Test</button>"));
  });

  it("says an AI test may be billed", () => {
    const html = renderToStaticMarkup(
      <table><tbody><ConnectorGroupRow connector={{ ...connector, type: "AI", values: { provider: "openrouter", defaultModel: "zz/model" } }} /></tbody></table>,
    );
    expect(html).toContain("may be billed");
  });

  it("shows neither the line nor a Test button for a disabled connector", () => {
    const html = renderToStaticMarkup(
      <table><tbody><ConnectorGroupRow connector={{ ...connector, status: "DISABLED" }} /></tbody></table>,
    );
    expect(html).not.toContain("Read-only check");
    expect(html).not.toContain("<button>");
  });
});
