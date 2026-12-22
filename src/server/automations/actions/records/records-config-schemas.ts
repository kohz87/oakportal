import { z } from "zod";
import { AUTO_APPLY_MODES } from "@/server/intake/auto-apply-keys";
import { COMPANY_PROFILE_KEYS, COMPANY_KEY_PREFIX } from "@/server/intake/appliers/field-keys";

// The settings of UPDATE_RECORDS_FROM_RESPONSE. companyFrom is "draft" (the company the form was started from), "contact" (the contact's only
// company) or "answer:<question key>" (a company found by the UEN given in that answer).
export const updateRecordsConfigSchema = z.object({
  contactMatch: z.enum(["email", "email_or_id"]).default("email"),
  proposeNewContact: z.boolean().default(false),
  companyFrom: z
    .string()
    .max(120)
    .regex(/^(draft|contact|answer:[A-Za-z0-9_.-]{1,100})$/)
    .default("draft"),
  autoApply: z.enum(AUTO_APPLY_MODES).default("off"),
});

export type UpdateRecordsConfig = z.infer<typeof updateRecordsConfigSchema>;

// The settings of PROPOSE_COMPANY_UPDATE: each company field and where its new value comes from (see parseCompanySource).
export const companyUpdateConfigSchema = z
  .object({
    fields: z.array(z.object({ companyField: z.string().max(80), source: z.string().min(1).max(300) })).min(1).max(20),
    autoApply: z.enum(AUTO_APPLY_MODES).default("off"),
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>();
    value.fields.forEach((row, index) => {
      const inList = row.companyField.startsWith(COMPANY_KEY_PREFIX) && COMPANY_PROFILE_KEYS.includes(row.companyField.slice(COMPANY_KEY_PREFIX.length));
      if (!inList) ctx.addIssue({ code: "custom", path: ["fields", index, "companyField"], message: "Choose a company field from the list." });
      if (seen.has(row.companyField)) ctx.addIssue({ code: "custom", path: ["fields", index, "companyField"], message: "Each company field can be set once." });
      seen.add(row.companyField);
    });
  });

export type CompanyUpdateConfig = z.infer<typeof companyUpdateConfigSchema>;
