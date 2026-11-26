import type { ConnectorType } from "@/generated/prisma/client";

// Group headings used on Setup › Connectors.
export const CONNECTOR_TYPE_LABELS: Record<ConnectorType, string> = {
  AI: "AI providers",
  SMTP: "Email (SMTP)",
  SHAREPOINT: "SharePoint",
  MAS_RATES: "MAS exchange rates",
  ACRA: "ACRA company data",
  SCREENING: "Sentroweb screening",
  ACCOUNTING: "Accounting",
  STORAGE: "File storage",
};

// The provider a connector of each type talks to. AI connectors choose theirs in the form.
export const DEFAULT_PROVIDER: Record<ConnectorType, string> = {
  AI: "openrouter",
  SMTP: "smtp",
  SHAREPOINT: "microsoft-graph",
  MAS_RATES: "mas-api",
  ACRA: "data-gov-sg",
  SCREENING: "sentroweb",
  ACCOUNTING: "xero",
  STORAGE: "local",
};

// Display names of the providers. The connector name is copied from here when it is saved.
export const PROVIDER_NAMES: Record<string, string> = {
  openrouter: "OpenRouter",
  anthropic: "Anthropic",
  openai: "OpenAI",
  smtp: "SMTP email",
  "microsoft-graph": "Microsoft Graph (SharePoint)",
  "mas-api": "MAS exchange rates",
  "data-gov-sg": "ACRA via data.gov.sg",
  sentroweb: "Sentroweb",
  xero: "Xero",
  quickbooks: "QuickBooks",
  local: "Local disk",
};
