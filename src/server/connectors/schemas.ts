import { z } from "zod";
import { CONNECTOR_TYPES } from "./connector-types";

export const connectorTypeSchema = z.enum(CONNECTOR_TYPES, { error: "Choose a connector type." });

export const connectorIdSchema = z.object({
  connectorId: z.string().min(1).max(64),
});

// A save: a new connector (no id) or a change to an existing one. values holds the settings of that type.
export const upsertConnectorSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  type: connectorTypeSchema,
  values: z.record(z.string(), z.unknown()),
});

// The form sends "true" or "false" for the enabled switch.
export const setConnectorEnabledSchema = z.object({
  connectorId: z.string().min(1).max(64),
  enabled: z.union([z.boolean(), z.enum(["true", "false"]).transform((value) => value === "true")]),
});

export const testConnectorSchema = z.object({
  connectorId: z.string().min(1).max(64),
  testRecipient: z
    .union([z.literal(""), z.email({ error: "Enter a valid email address to send the test to." })])
    .optional()
    .transform((value) => (value ? value : undefined)),
});

export const usageListSchema = z.object({
  connectorId: z.string().min(1).max(64).optional(),
  /** How many rows a page holds, and the page asked for (from 1). */
  limit: z.coerce.number().int().min(1).max(200).default(50),
  page: z.coerce.number().int().min(1).max(100000).default(1),
});
