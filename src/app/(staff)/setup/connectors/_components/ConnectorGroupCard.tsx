import { Card, Icon } from "@/components/ui";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { ConnectorGroupRow } from "./ConnectorGroupRow";
import { PlannedConnectorRow } from "./PlannedConnectorRow";

export interface ConnectorGroupCardProps {
  label: string;
  connectors: readonly ConnectorDto[];
  planned: readonly { name: string }[];
}

// One card per group, with the mockup's six columns. A row opens the configure drawer; the default and on/off
// switches live in that drawer.
export function ConnectorGroupCard({ label, connectors, planned }: ConnectorGroupCardProps) {
  return (
    <Card title={label}>
      <div className="t-own">
        <table className="t">
          <thead>
            <tr>
              <th>Provider</th>
              <th>Scope</th>
              <th>Status</th>
              <th className="num">Calls</th>
              <th>Last used</th>
              <th>Test</th>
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
                <td colSpan={6}>
                  <div className="empty">
                    <Icon name="inbox" size={22} />
                    <b>No connectors yet</b>
                    <span>Use Add connector to set one up.</span>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
