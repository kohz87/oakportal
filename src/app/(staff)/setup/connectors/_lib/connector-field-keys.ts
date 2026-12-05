import type { ConnectorType } from "@/generated/prisma/client";
import { CONNECTOR_VALUE_SCHEMAS } from "@/server/connectors/provider-schemas";

// The field keys of one connector type that its form shows a message beside (every setting except the TLS tick box). Other
// messages are listed under the form.
export function connectorFieldKeys(type: ConnectorType): string[] {
  return Object.keys(CONNECTOR_VALUE_SCHEMAS[type].shape).filter((key) => key !== "secure");
}
