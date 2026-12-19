import Link from "next/link";
import { Pill } from "@/components/ui";
import { formatRelativeDate } from "@/lib/time/format";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { describeConnectorTest } from "../_lib/describe-connector-test";
import { ConnectorStatusPill } from "./ConnectorStatusPill";
import { ConnectorTestButton } from "./ConnectorTestButton";

export interface ConnectorGroupRowProps {
  connector: ConnectorDto;
  /** This is the connector the features use although it is not marked default. */
  inUse?: boolean;
}

// One saved connector as a clickable row (it opens the configure drawer): provider, scope, status, calls (a link to
// the usage log), last used and a Test button with a line saying what the test does.
export function ConnectorGroupRow({ connector, inUse = false }: ConnectorGroupRowProps) {
  const enabled = connector.status === "ENABLED";
  return (
    <tr className="click">
      <td data-l="Provider">
        <Link href={"/setup/connectors?editing=" + connector.id} className="row-link">
          <b>{connector.name}</b>
        </Link>
      </td>
      <td data-l="Scope">
        <Pill tone="blue">Workspace</Pill>
      </td>
      <td data-l="Status">
        <ConnectorStatusPill status={connector.status} isDefault={connector.isDefault} inUse={inUse} />
      </td>
      <td data-l="Calls" className="num">
        <Link href="/setup/connectors?tab=usage" title="Open the usage log">{connector.calls}</Link>
      </td>
      <td data-l="Last used">{connector.lastUsedAt ? formatRelativeDate(new Date(connector.lastUsedAt)) : "Never"}</td>
      <td data-l="Test">
        {enabled ? (
          <div className="stack">
            <span className="mut">{describeConnectorTest(connector.type, connector.values).short}</span>
            <ConnectorTestButton
              connectorId={connector.id}
              disabled={false}
              lastStatus={connector.lastTestStatus}
              lastMessage={connector.lastTestMessage}
            />
          </div>
        ) : (
          "—"
        )}
      </td>
    </tr>
  );
}
