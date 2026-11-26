import { ButtonLink, Pill } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { ConnectorDefaultButton } from "./ConnectorDefaultButton";
import { ConnectorEnabledButton } from "./ConnectorEnabledButton";
import { ConnectorStatusPill } from "./ConnectorStatusPill";
import { ConnectorTestButton } from "./ConnectorTestButton";

export interface ConnectorGroupRowProps {
  connector: ConnectorDto;
}

// One saved connector: its status, use, last test and the actions on it.
export function ConnectorGroupRow({ connector }: ConnectorGroupRowProps) {
  const enabled = connector.status === "ENABLED";
  return (
    <tr>
      <td data-l="Provider">
        <b>{connector.name}</b>
      </td>
      <td data-l="Scope">
        <Pill tone="blue">Workspace</Pill>
      </td>
      <td data-l="Status">
        <ConnectorStatusPill status={connector.status} isDefault={connector.isDefault} />
      </td>
      <td data-l="Calls" className="num">
        {connector.calls}
      </td>
      <td data-l="Last used">{connector.lastUsedAt ? formatDateTime(new Date(connector.lastUsedAt)) : "Never"}</td>
      <td data-l="Test">
        <ConnectorTestButton
          connectorId={connector.id}
          disabled={!enabled}
          lastStatus={connector.lastTestStatus}
          lastMessage={connector.lastTestMessage}
        />
      </td>
      <td data-l="Actions">
        <div className="stack">
          <ButtonLink href={"/setup/connectors?editing=" + connector.id} size="sm">
            Configure
          </ButtonLink>
          <ConnectorDefaultButton connectorId={connector.id} isDefault={connector.isDefault} enabled={enabled} />
          <ConnectorEnabledButton connectorId={connector.id} enabled={enabled} />
        </div>
      </td>
    </tr>
  );
}
