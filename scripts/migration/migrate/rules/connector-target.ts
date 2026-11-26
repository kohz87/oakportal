import type { ConnectorType } from "@/generated/prisma/client";

export interface ConnectorTarget {
  type: ConnectorType;
  provider: string;
}

// Oakcloud providers that Oakportal has a connector for. Google, Mistral and OneDrive have none.
const TARGETS: Record<string, ConnectorTarget> = {
  OPENROUTER: { type: "AI", provider: "openrouter" },
  ANTHROPIC: { type: "AI", provider: "anthropic" },
  OPENAI: { type: "AI", provider: "openai" },
  SHAREPOINT: { type: "SHAREPOINT", provider: "microsoft-graph" },
};

export function connectorTarget(sourceProvider: unknown): ConnectorTarget | null {
  return typeof sourceProvider === "string" ? (TARGETS[sourceProvider] ?? null) : null;
}
