// The rule values a builder save may send, with Oakcloud's limits. Every key is optional and nullable (null clears it), and an
// unknown key is refused. answerTypeSchema lists the answer types a short-text question may take.
import { z } from "zod";

const day = z.string().regex(/^(today|\d{4}-\d{2}-\d{2})$/);
const offsetDays = z.number().int().min(-3650).max(3650);
const offsetMonths = z.number().int().min(-120).max(120);

export const rulesPatchSchema = z
  .object({
    minLength: z.number().int().min(0).max(5000).nullable().optional(),
    maxLength: z.number().int().min(1).max(5000).nullable().optional(),
    min: z.number().finite().nullable().optional(),
    max: z.number().finite().nullable().optional(),
    equal: z.number().finite().nullable().optional(),
    startsWith: z.string().max(200).nullable().optional(),
    containsText: z.string().max(200).nullable().optional(),
    notContainsText: z.string().max(200).nullable().optional(),
    endsWith: z.string().max(200).nullable().optional(),
    minDate: day.nullable().optional(),
    maxDate: day.nullable().optional(),
    minDateFieldKey: z.string().max(200).nullable().optional(),
    maxDateFieldKey: z.string().max(200).nullable().optional(),
    minDateOffsetDays: offsetDays.nullable().optional(),
    maxDateOffsetDays: offsetDays.nullable().optional(),
    minDateOffsetMonths: offsetMonths.nullable().optional(),
    maxDateOffsetMonths: offsetMonths.nullable().optional(),
    defaultValue: z.string().max(5000).nullable().optional(),
    defaultToday: z.boolean().nullable().optional(),
    alwaysDefaultToday: z.boolean().nullable().optional(),
    splitPhoneCountryCode: z.boolean().nullable().optional(),
    phoneDefaultCountryCode: z.string().regex(/^\+\d{1,4}$/).nullable().optional(),
    timezoneDefault: z.string().max(64).nullable().optional(),
    maxFileSizeMb: z.number().int().min(1).max(100).nullable().optional(),
    allowMultipleFiles: z.boolean().nullable().optional(),
    allowedMimeTypes: z.array(z.string().max(200)).max(20).nullable().optional(),
    uploadFileNameTemplate: z.string().max(240).nullable().optional(),
  })
  .strict();

export const answerTypeSchema = z.enum(["text", "email", "phone", "number", "date", "time_timezone"]);
