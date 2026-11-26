import type { RecurrenceDefinition } from "../recurrence-schema";

// Shared pieces of the statutory presets. Every preset is annual and applies to all companies.
export const ANNUAL_RECURRENCE: RecurrenceDefinition = { schemaVersion: 1, kind: "ANNUALLY" };

export const ALL_COMPANIES = { schemaVersion: 1 as const, kind: "ALL" as const, conditions: [] as [] };
