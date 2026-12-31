import { z } from "zod";
import type { ConnectorType } from "@/generated/prisma/client";
import { isHttpsOrLoopback } from "./is-https-or-loopback";
import { microsoft365ValuesSchema } from "./microsoft-365-values-schema";
import { secretText } from "./secret-text";
import { trimmedText } from "./trimmed-text";

// The settings each connector type stores (encrypted as JSON). Secret fields default to "" on input,
// and the save step fills them from the saved connector when they are blank.
const httpsUrl = z
  .url({ error: "Enter a full address, for example https://example.com." })
  .refine((value) => isHttpsOrLoopback(value), { error: "Use an https address." });

export const AI_PROVIDER_IDS = ["openrouter", "anthropic", "openai"] as const;

// The purposes that can use their own model. Others use the default model.
export const AI_PURPOSES = ["bizfile-extraction", "signature-placement", "form-review"] as const;

const purposeModels = z
  .record(z.string(), z.string().trim().max(200))
  .default({})
  .transform((map) =>
    Object.fromEntries(
      Object.entries(map).filter(([key, model]) => model.length > 0 && (AI_PURPOSES as readonly string[]).includes(key)),
    ),
  );

export const smtpValuesSchema = z.object({
  host: trimmedText(255).min(1, { error: "Enter the SMTP host." }),
  port: z.coerce.number().int().min(1, { error: "Enter a port from 1 to 65535." }).max(65535, { error: "Enter a port from 1 to 65535." }),
  secure: z.boolean(),
  user: trimmedText(255).default(""),
  pass: secretText,
  fromAddress: z.email({ error: "Enter a valid from address." }),
  fromName: trimmedText(120).default(""),
});

export const aiValuesSchema = z.object({
  provider: z.enum(AI_PROVIDER_IDS, { error: "Choose a provider." }),
  apiKey: secretText,
  defaultModel: trimmedText(200).min(1, { error: "Enter a default model." }),
  purposeModels,
});

export const masRatesValuesSchema = z.object({
  endpoint: httpsUrl,
  apiKey: secretText,
});

// The sync reads one fixed data.gov.sg collection, so only the key is kept. An older saved config that still has a datasetId is
// accepted; the extra field is dropped.
export const acraValuesSchema = z.object({
  apiKey: secretText,
});

// The sign-in to Sentroweb that a check uses. Only the origin of the address is kept.
export const screeningValuesSchema = z.object({
  baseUrl: httpsUrl.transform((value) => new URL(value).origin),
  accountId: trimmedText(100).min(1, { error: "Enter the company registration no." }),
  username: trimmedText(255).min(1, { error: "Enter the username." }),
  password: secretText,
});

export const emptyValuesSchema = z.object({});

export const CONNECTOR_VALUE_SCHEMAS = {
  AI: aiValuesSchema,
  SMTP: smtpValuesSchema,
  SHAREPOINT: microsoft365ValuesSchema,
  MAS_RATES: masRatesValuesSchema,
  ACRA: acraValuesSchema,
  SCREENING: screeningValuesSchema,
  ACCOUNTING: emptyValuesSchema,
  STORAGE: emptyValuesSchema,
} satisfies Record<ConnectorType, z.ZodType>;
