import type { ConnectorType } from "@/generated/prisma/client";
import { readFormText } from "../../../_shared/read-form-text";
import { AI_PURPOSES } from "@/server/connectors/provider-schemas";

export interface ConnectorFormValues {
  id: string | undefined;
  type: ConnectorType;
  values: Record<string, unknown>;
}

const TEXT_FIELDS = [
  "name", "provider", "port", "host", "user", "pass", "fromAddress", "fromName", "apiKey", "defaultModel",
  "tenantId", "clientId", "clientSecret", "siteId", "driveId", "endpoint", "datasetId", "baseUrl",
] as const;

// Reads the configure drawer's FormData into the values the service expects. Text is trimmed.
// Checkboxes become booleans. Model fields for AI purposes go into purposeModels.
export function readConnectorFormValues(formData: FormData): ConnectorFormValues {
  const id = readFormText(formData, "connectorId") || undefined;
  const type = readFormText(formData, "type") as ConnectorType;
  const values: Record<string, unknown> = {};
  for (const field of TEXT_FIELDS) {
    if (formData.has(field)) values[field] = readFormText(formData, field);
  }
  if (type === "SMTP") values.secure = formData.get("secure") === "on";
  if (type === "AI") {
    values.purposeModels = Object.fromEntries(
      AI_PURPOSES.map((purpose) => [purpose, readFormText(formData, "purpose_" + purpose)]),
    );
  }
  return { id, type, values };
}
