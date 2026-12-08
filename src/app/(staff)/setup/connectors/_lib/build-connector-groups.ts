import type { ConnectorType } from "@/generated/prisma/client";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { PLANNED_PROVIDERS } from "./planned-providers";

export interface ConnectorGroupView {
  label: string;
  connectors: ConnectorDto[];
  planned: readonly { name: string }[];
}

const GROUPS: readonly { label: string; types: readonly ConnectorType[]; planned: boolean }[] = [
  { label: "AI providers", types: ["AI"], planned: false },
  { label: "Microsoft 365", types: ["SHAREPOINT"], planned: false },
  { label: "Storage and email", types: ["SMTP", "STORAGE"], planned: false },
  { label: "Rates and company data", types: ["MAS_RATES", "ACRA", "SCREENING"], planned: false },
  { label: "Accounting", types: ["ACCOUNTING"], planned: true },
];

// Sorts the connectors into the page's card groups. Planned accounting providers are listed with no test.
export function buildConnectorGroups(connectors: readonly ConnectorDto[]): ConnectorGroupView[] {
  return GROUPS.map((group) => ({
    label: group.label,
    connectors: connectors.filter((connector) => group.types.includes(connector.type)),
    planned: group.planned ? PLANNED_PROVIDERS : [],
  }));
}
