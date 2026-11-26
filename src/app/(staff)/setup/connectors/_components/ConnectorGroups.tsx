import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { buildConnectorGroups } from "../_lib/build-connector-groups";
import { ConnectorGroupCard } from "./ConnectorGroupCard";

export interface ConnectorGroupsProps {
  connectors: readonly ConnectorDto[];
}

// The grouped cards of the connectors tab, in the mockup's order.
export function ConnectorGroups({ connectors }: ConnectorGroupsProps) {
  return (
    <>
      {buildConnectorGroups(connectors).map((group) => (
        <ConnectorGroupCard key={group.label} label={group.label} connectors={group.connectors} planned={group.planned} />
      ))}
    </>
  );
}
