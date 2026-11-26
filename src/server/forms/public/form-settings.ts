import { z } from "zod";

export interface FormPublicSettings {
  acceptingResponses: boolean;
  closesAt: Date | null;
  saveAndContinue: boolean;
}

const settingsSchema = z.object({
  acceptingResponses: z.boolean().optional(),
  closesAt: z.string().nullable().optional(),
  saveAndContinue: z.boolean().optional(),
});

// Reads the form's settings JSON. Anything missing or malformed takes the default: accepting, saving allowed.
export function parseFormSettings(raw: unknown): FormPublicSettings {
  const parsed = settingsSchema.safeParse(raw ?? {});
  const value = parsed.success ? parsed.data : {};
  const closes = value.closesAt ? new Date(value.closesAt) : null;
  return {
    acceptingResponses: value.acceptingResponses ?? true,
    closesAt: closes && !Number.isNaN(closes.getTime()) ? closes : null,
    saveAndContinue: value.saveAndContinue ?? true,
  };
}
