import { z } from "zod";
import { NAME_CHECK_NAME_MAX_LENGTH, NAME_CHECK_NAME_MIN_LENGTH } from "@/lib/forms/name-check/name-check-types";

// One name check: the key of the company name question and the name typed in it. The name is trimmed, then must be 2 to 300 characters.
export const nameCheckRequestSchema = z.object({
  fieldKey: z.string().min(1).max(200),
  name: z.string().trim().min(NAME_CHECK_NAME_MIN_LENGTH).max(NAME_CHECK_NAME_MAX_LENGTH),
});

export type NameCheckRequest = z.infer<typeof nameCheckRequestSchema>;
