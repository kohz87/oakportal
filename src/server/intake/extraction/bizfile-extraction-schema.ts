import { CompanyStatus, EntityType } from "@/generated/prisma/enums";
import { z } from "zod";
import { ssicOrNull } from "@/lib/companies/ssic-or-null";

const isoDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date form YYYY-MM-DD.")
  .refine((value) => !Number.isNaN(Date.parse(value + "T00:00:00Z")), "Not a real date.");

const shortText = (max: number) => z.string().trim().min(1).max(max);

// Only company profile and registered address come from a BizFile. Officers, shareholders and ID numbers are not read.
export const bizfileAddressSchema = z.object({
  block: shortText(20).nullish(),
  streetName: shortText(200),
  level: shortText(10).nullish(),
  unit: shortText(10).nullish(),
  buildingName: shortText(200).nullish(),
  postalCode: z.string().regex(/^\d{6}$/, "Enter a 6-digit postal code."),
});

// zod strips keys that are not listed here, so anything else the model returns is dropped.
export const bizfileExtractionSchema = z.object({
  name: shortText(200).nullish(),
  uen: z.string().trim().toUpperCase().regex(/^[0-9A-Z]{8,10}$/).nullish(),
  entityType: z.enum(EntityType).nullish(),
  status: z.enum(CompanyStatus).nullish(),
  incorporationDate: isoDay.nullish(),
  registrationDate: isoDay.nullish(),
  // A code that is not exactly five digits is dropped rather than carried into a form that would refuse it.
  primarySsicCode: z.string().nullish().transform((value) => ssicOrNull(value)).optional(),
  primarySsicDescription: shortText(200).nullish(),
  registeredAddress: bizfileAddressSchema.nullish(),
});

export type BizfileExtraction = z.infer<typeof bizfileExtractionSchema>;
