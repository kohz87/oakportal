import { comparable } from "./comparable-setting";
import type { ConnectorType } from "@/generated/prisma/client";

// The settings that name where a connector sends data or credentials. A saved secret is only reused
// while these stay the same. Connectors with a fixed destination (ACRA) or none (ACCOUNTING, STORAGE) list nothing.
export const DESTINATION_KEYS: Record<ConnectorType, readonly string[]> = {
  AI: ["provider"],
  SMTP: ["host", "port", "secure"],
  SHAREPOINT: ["tenantId"],
  MAS_RATES: ["endpoint"],
  ACRA: [],
  SCREENING: ["baseUrl"],
  ACCOUNTING: [],
  STORAGE: [],
};

// True when a save sends the connector somewhere other than the saved destination.
export function destinationChanged(
  type: ConnectorType,
  incoming: Record<string, unknown>,
  saved: Record<string, unknown>,
): boolean {
  return DESTINATION_KEYS[type].some((key) => comparable(key, incoming[key]) !== comparable(key, saved[key]));
}
