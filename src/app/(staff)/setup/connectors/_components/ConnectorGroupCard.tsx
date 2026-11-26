import { Card } from "@/components/ui";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { ConnectorGroupRow } from "./ConnectorGroupRow";
import { PlannedConnectorRow } from "./PlannedConnectorRow";

export interface ConnectorGroupCardProps {
  label: string;
  connectors: readonly ConnectorDto[];
  planned: readonly { name: string }[];
}

// One card per group, with a table of its connectors. Long tables scroll with the page.
export function ConnectorGroupCard({ label, connectors, planned }: ConnectorGroupCardProps) {
  return (
    <Card title={label} flush>
      <table className="t">
        <thead>
          <tr>
            <th>Provider</th>
            <th>Scope</th>
            <th>Status</th>
            <th className="num">Calls</th>
            <th>Last used</th>
            <th>Test</th>
            <th className="w-nowrap" aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {connectors.map((connector) => (
            <ConnectorGroupRow key={connector.id} connector={connector} />
          ))}
          {planned.map((provider) => (
            <PlannedConnectorRow key={provider.name} name={provider.name} />
          ))}
          {connectors.length === 0 && planned.length === 0 ? (
            <tr>
              <td colSpan={7}>
                <div className="empty">No connectors yet. Use Add connector to set one up.</div>
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </Card>
  );
}
