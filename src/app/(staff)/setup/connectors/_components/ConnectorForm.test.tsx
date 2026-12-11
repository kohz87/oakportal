import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { ConnectorForm } from "./ConnectorForm";

vi.mock("@/app/(staff)/_shared/use-kept-form", () => ({
  useKeptForm: () => ({ state: null, pending: false, blocked: false, formProps: {} }),
}));
vi.mock("@/app/(staff)/_shared/FormError", () => ({ FormError: () => null }));
vi.mock("../actions/save-connector-action", () => ({ saveConnectorAction: vi.fn() }));
vi.mock("./ConnectorDefaultButton", () => ({ ConnectorDefaultButton: () => null }));
vi.mock("./ConnectorEnabledButton", () => ({ ConnectorEnabledButton: () => null }));
vi.mock("./ConnectorFieldsByType", () => ({ ConnectorFieldsByType: () => null }));
vi.mock("./SyncCalendarButton", () => ({ SyncCalendarButton: () => null }));
vi.mock("./ConnectorTestButton", () => ({ ConnectorTestButton: () => <button>Test</button> }));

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
  values: { tenantId: "zz-tenant", siteId: "firm.sharepoint.example,aaa,bbb" },
  secretsSet: {},
  modelIds: [],
};

describe("ConnectorForm", () => {
  it("states what the test reads before the Test button", () => {
    const html = renderToStaticMarkup(<ConnectorForm connector={connector} initialType="SHAREPOINT" onDone={vi.fn()} onCancel={vi.fn()} />);
    expect(html).toContain("library on firm.sharepoint.example");
    expect(html).toContain("Nothing is written");
    expect(html.indexOf("library on firm.sharepoint.example")).toBeLessThan(html.indexOf("<button>Test</button>"));
  });

  it("shows no test sentence for a new connector", () => {
    const html = renderToStaticMarkup(<ConnectorForm connector={null} initialType="SHAREPOINT" onDone={vi.fn()} onCancel={vi.fn()} />);
    expect(html).not.toContain("Nothing is written");
  });
});
