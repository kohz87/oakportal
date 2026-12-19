import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { ConnectorGroupCard } from "./ConnectorGroupCard";

vi.mock("./ConnectorGroupRow", () => ({
  ConnectorGroupRow: ({ connector, inUse }: { connector: ConnectorDto; inUse?: boolean }) => (
    <tr>
      <td>{connector.name + (inUse ? " [in use]" : "")}</td>
    </tr>
  ),
}));
vi.mock("./PlannedConnectorRow", () => ({ PlannedConnectorRow: () => null }));

// Builds full connector rows from the few fields each test cares about, and renders the group card with them.
const render = (rows: Array<Partial<ConnectorDto> & { id: string }>) =>
  renderToStaticMarkup(
    <ConnectorGroupCard
      label="AI"
      planned={[]}
      connectors={rows.map((row) => ({
        type: "AI",
        name: "ZZ UX TEST " + row.id,
        provider: "openrouter",
        providerLabel: "OpenRouter",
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
        ...row,
      }))}
    />,
  );

describe("ConnectorGroupCard", () => {
  it("marks the only enabled AI connector as in use, with no note", () => {
    const html = render([{ id: "one" }]);
    expect(html).toContain("ZZ UX TEST one [in use]");
    expect(html).not.toContain("none is the default");
  });

  it("says a default must be chosen when several are enabled and none is the default", () => {
    const html = render([{ id: "one" }, { id: "two" }]);
    expect(html).not.toContain("[in use]");
    expect(html).toContain("More than one AI connector is switched on and none is the default. Open the one to use and choose Make default.");
  });

  it("marks nothing in a group that is not AI", () => {
    const html = render([{ id: "one", type: "SMTP" }, { id: "two", type: "SMTP" }]);
    expect(html).not.toContain("[in use]");
    expect(html).not.toContain("none is the default");
  });
});
