import { z } from "zod";

// Trimmed text up to max characters; blank or missing becomes null.
export const optionalText = (max: number) =>
  z.string().trim().max(max).nullish().transform((value) => (value ? value : null));
