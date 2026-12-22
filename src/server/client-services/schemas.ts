import { z } from "zod";
import { dayInput, idInput } from "@/server/deadlines/schemas";

export const parameterValuesInput = z.record(z.string().min(1).max(100), z.unknown()).default({});

export const listClientServicesSchema = z.object({ companyId: idInput, archived: z.boolean().optional() });
export const SERVICE_STATUS_FILTERS = ["active", "paused", "ended", "all", "archived"] as const;
export type ServiceStatusFilter = (typeof SERVICE_STATUS_FILTERS)[number];

export const rosterSchema = z.object({
  limit: z.number().int().min(1).max(500).default(200),
  /** The page of companies, from 1. The Services page pages services instead, with serviceIds and the first page here. */
  page: z.number().int().min(1).max(100000).default(1),
  status: z.enum(SERVICE_STATUS_FILTERS).default("active"),
  // Matches company name, UEN or service name.
  q: z.string().trim().max(100).optional(),
  // One service family: its services only (and their companies), and the tab counts follow it.
  family: z.string().trim().max(200).optional(),
  // Only these services (and their companies): the page of a column-sorted list, found with listServiceSortKeys.
  serviceIds: z.array(idInput).max(500).optional(),
  // Only this company's services (the company picked in the top bar).
  companyId: idInput.optional(),
});

// The services a column sort orders: all that the status, search, family and company match.
export const sortKeysSchema = z.object({
  status: z.enum(SERVICE_STATUS_FILTERS).default("active"),
  q: z.string().trim().max(100).optional(),
  family: z.string().trim().max(200).optional(),
  withNext: z.boolean().optional(),
  companyId: idInput.optional(),
});

export const assignServiceSchema = z.object({
  companyId: idInput,
  serviceVariantId: idInput,
  startDate: dayInput,
  engagementStartYearOfAssessment: z.number({ error: "Enter a four-digit year, such as 2027." }).int("Enter a four-digit year, such as 2027.").min(1900, "Enter a four-digit year, such as 2027.").max(2200, "Enter a four-digit year, such as 2027.").nullable().optional(),
  parameterValues: parameterValuesInput,
});

export const updateServiceParametersSchema = z.object({
  clientServiceId: idInput,
  ruleId: idInput,
  parameterValues: parameterValuesInput,
});

export const endServiceSchema = z.object({
  clientServiceId: idInput,
  endDate: dayInput,
  reason: z.string().trim().min(1).max(500).optional(),
});

export const pauseServiceSchema = z.object({
  clientServiceId: idInput,
  reason: z.string().trim().min(1).max(500).optional(),
});

export const resumeServiceSchema = z.object({ clientServiceId: idInput });

export const generateCyclesSchema = z.object({ clientServiceId: idInput });
