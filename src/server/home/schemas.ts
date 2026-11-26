import { z } from "zod";

export const itemKeySchema = z.object({ itemKey: z.string().trim().min(1).max(120) });
