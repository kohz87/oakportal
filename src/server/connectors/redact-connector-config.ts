import type { ConnectorType } from "@/generated/prisma/client";
import { CONNECTOR_VALUE_SCHEMAS } from "./provider-schemas";
import { SECRET_KEYS } from "./secret-keys";

export interface RedactedConnectorConfig {
  values: Record<string, unknown>;
  secretsSet: Record<string, boolean>;
}

// Splits saved settings into the values the form may show and the secret fields that are set.
// Only keys in the type's settings schema are copied, so a stray or legacy key never reaches the browser.
// A secret's value is never copied into the result.
export function redactConnectorConfig(type: ConnectorType, config: Record<string, unknown>): RedactedConnectorConfig {
  const secrets = SECRET_KEYS[type];
  const shape = (CONNECTOR_VALUE_SCHEMAS[type] as unknown as { shape: Record<string, unknown> }).shape;
  const values: Record<string, unknown> = {};
  for (const key of Object.keys(shape)) {
    if (!secrets.includes(key) && key in config) values[key] = config[key];
  }
  const secretsSet: Record<string, boolean> = {};
  for (const key of secrets) {
    const value = config[key];
    secretsSet[key] = typeof value === "string" && value.length > 0;
  }
  return { values, secretsSet };
}
