import { Pill, type PillTone } from "@/components/ui";
import type { ConnectorStatusValue } from "@/server/connectors/connector-dto";

const STATUS_TONE: Record<ConnectorStatusValue, PillTone> = { ENABLED: "green", DISABLED: "grey", PLANNED: "grey" };
const STATUS_LABEL: Record<ConnectorStatusValue, string> = { ENABLED: "Enabled", DISABLED: "Disabled", PLANNED: "Planned" };

export interface ConnectorStatusPillProps {
  status: ConnectorStatusValue;
  isDefault: boolean;
  /** Not the default, but the one the features use (the only enabled connector of its type). */
  inUse?: boolean;
}

// The status pill, plus a Default pill for the default connector of its type, or an In use pill for the only enabled one when none is the default.
export function ConnectorStatusPill({ status, isDefault, inUse = false }: ConnectorStatusPillProps) {
  return (
    <>
      <Pill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Pill>
      {isDefault ? <Pill tone="violet">Default</Pill> : null}
      {inUse && !isDefault ? <Pill tone="blue">In use</Pill> : null}
    </>
  );
}
