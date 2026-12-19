import { Card, Icon, ResizableTableBox } from "@/components/ui";
import { AI_MAKE_DEFAULT_HERE, AI_NEEDS_DEFAULT_TEXT } from "@/lib/ai/ai-needs-default-text";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { connectorInUse } from "../_lib/connector-in-use";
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
  // Only the AI group says which connector is used or that one must be made the default; the others keep their usual look.
  const inUse = connectors.length > 0 && connectors.every((connector) => connector.type === "AI") ? connectorInUse(connectors) : null;
  return (
    <Card title={label}>
      <ResizableTableBox>
        <table className="t">
          <thead>
            <tr>
              <th data-col="provider">Provider</th>
              <th data-col="scope">Scope</th>
              <th data-col="status">Status</th>
              <th className="num" data-col="calls">Calls</th>
              <th data-col="lastUsed">Last used</th>
              <th data-col="test">Test</th>
            </tr>
          </thead>
          <tbody>
            {connectors.map((connector) => (
              <ConnectorGroupRow key={connector.id} connector={connector} inUse={connector.id === inUse?.inUseId} />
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
      </ResizableTableBox>
      {inUse?.needsDefault ? (
        <p className="foot-note" role="status">
          {AI_NEEDS_DEFAULT_TEXT} {AI_MAKE_DEFAULT_HERE}
        </p>
      ) : null}
    </Card>
  );
}
