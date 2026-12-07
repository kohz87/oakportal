import type { ConnectorType } from "@/generated/prisma/client";
import { CONNECTOR_TYPES } from "@/server/connectors/connector-types";
import { firstParam } from "@/lib/url/first-param";

export interface ConnectorSearch {
  tab: "connectors" | "usage";
  /** The connector whose configure drawer is open, or null. */
  editing: string | null;
  /** True when the Add connector drawer is open. */
  isNew: boolean;
  /** The type preselected in the Add connector drawer. */
  newType: ConnectorType;
}

type RawParams = Record<string, string | string[] | undefined>;

// Reads the page's URL state: the tab, the open configure drawer and the Add connector drawer.
export function readConnectorSearch(params: RawParams): ConnectorSearch {
  const requested = firstParam(params.type) ?? "";
  const newType = (CONNECTOR_TYPES as readonly string[]).includes(requested) ? (requested as ConnectorType) : "AI";
  return {
    tab: firstParam(params.tab) === "usage" ? "usage" : "connectors",
    editing: firstParam(params.editing) || null,
    isNew: firstParam(params.new) === "1",
    newType,
  };
}
