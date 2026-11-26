import type { ConnectorType } from "@/generated/prisma/client";

export type ConnectorStatusValue = "ENABLED" | "DISABLED" | "PLANNED";

// What the browser may see of a connector. Secrets never appear here: secretsSet says only whether one is saved.
export interface ConnectorDto {
  id: string;
  type: ConnectorType;
  name: string;
  provider: string;
  providerLabel: string;
  isDefault: boolean;
  status: ConnectorStatusValue;
  calls: number;
  lastUsedAt: string | null;
  lastTestedAt: string | null;
  lastTestStatus: "PASSED" | "FAILED" | null;
  lastTestMessage: string | null;
  /** Non-secret settings, for the configure drawer. */
  values: Record<string, unknown>;
  /** Per secret field: true when a value is saved. */
  secretsSet: Record<string, boolean>;
  /** The AI models this connector is set up to use. */
  modelIds: string[];
}

export interface ConnectorUsageDto {
  id: string;
  connectorId: string;
  connectorName: string;
  connectorType: ConnectorType | null;
  model: string;
  provider: string;
  operation: string | null;
  success: boolean;
  totalTokens: number;
  costCents: number;
  latencyMs: number | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface ConnectorTestResultDto {
  ok: boolean;
  status: "PASSED" | "FAILED";
  message: string;
}
