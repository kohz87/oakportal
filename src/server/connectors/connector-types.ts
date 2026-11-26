import type { ConnectorType } from "@/generated/prisma/client";

// Every connector type, in the order Setup › Connectors lists them.
export const CONNECTOR_TYPES = ["AI", "SMTP", "SHAREPOINT", "MAS_RATES", "ACRA", "SCREENING", "ACCOUNTING", "STORAGE"] as const satisfies readonly ConnectorType[];
