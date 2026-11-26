import { z } from "zod";
import type { ConnectorType } from "@/generated/prisma/client";
import { isHttpsOrLoopback } from "./is-https-or-loopback";
import { trimmedText } from "./trimmed-text";

// The settings each connector type stores (encrypted as JSON). Secret fields default to "" on input,
// and the save step fills them from the saved connector when they are blank.
const secretText = z.string().max(1000).default("");

const httpsUrl = z
  .url({ error: "Enter a full address, for example https://example.com." })
  .refine((value) => isHttpsOrLoopback(value), { error: "Use an https address." });

export const AI_PROVIDER_IDS = ["openrouter", "anthropic", "openai"] as const;

// The purposes that can use their own model. Others use the default model.
export const AI_PURPOSES = ["bizfile-extraction"] as const;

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

export const sharePointValuesSchema = z.object({
  tenantId: trimmedText(100).min(1, { error: "Enter the Microsoft Entra tenant ID." }),
  clientId: trimmedText(100).min(1, { error: "Enter the app client ID." }),
  clientSecret: secretText,
  siteId: trimmedText(500).min(1, { error: "Enter the SharePoint site ID." }),
  driveId: trimmedText(500).default(""),
});

export const masRatesValuesSchema = z.object({
  endpoint: httpsUrl,
  apiKey: secretText,
});

export const acraValuesSchema = z.object({
  datasetId: trimmedText(120)
    .min(1, { error: "Enter the data.gov.sg dataset ID." })
    .regex(/^[A-Za-z0-9_-]+$/, { error: "The dataset ID has letters, digits, - or _ only." }),
  apiKey: secretText,
});

// Only the origin is kept, as in the Sentroweb client.
export const screeningValuesSchema = z.object({
  baseUrl: httpsUrl.transform((value) => new URL(value).origin),
  apiKey: secretText,
});

export const emptyValuesSchema = z.object({});

export const CONNECTOR_VALUE_SCHEMAS = {
  AI: aiValuesSchema,
  SMTP: smtpValuesSchema,
  SHAREPOINT: sharePointValuesSchema,
  MAS_RATES: masRatesValuesSchema,
  ACRA: acraValuesSchema,
  SCREENING: screeningValuesSchema,
  ACCOUNTING: emptyValuesSchema,
  STORAGE: emptyValuesSchema,
} satisfies Record<ConnectorType, z.ZodType>;
