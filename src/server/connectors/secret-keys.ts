import type { ConnectorType } from "@/generated/prisma/client";

// Fields of each connector's settings that are secrets. They are stored encrypted, never returned to the browser,
// and a blank value on save keeps the saved secret.
export const SECRET_KEYS: Record<ConnectorType, readonly string[]> = {
  AI: ["apiKey"],
  SMTP: ["pass"],
  SHAREPOINT: ["clientSecret"],
  MAS_RATES: ["apiKey"],
  ACRA: ["apiKey"],
  SCREENING: ["password"],
  ACCOUNTING: [],
  STORAGE: [],
};

// Secrets a connector cannot work without. Saving fails until each one is set.
export const REQUIRED_SECRET_KEYS: Record<ConnectorType, readonly string[]> = {
  AI: ["apiKey"],
  SMTP: [],
  SHAREPOINT: ["clientSecret"],
  MAS_RATES: [],
  ACRA: [],
  SCREENING: ["password"],
  ACCOUNTING: [],
  STORAGE: [],
};

// The message shown under the field when a required secret is missing.
export const REQUIRED_SECRET_MESSAGES: Record<string, string> = {
  apiKey: "Enter the API key.",
  clientSecret: "Enter the client secret.",
  password: "Enter the password.",
};
