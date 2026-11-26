import { z } from "zod";

// Trimmed text up to max characters. Missing stays undefined (the stored value is kept); blank clears it.
export const keptText = (max: number) =>
  z.string().trim().max(max).optional().transform((value) => (value === undefined ? undefined : value || null));
