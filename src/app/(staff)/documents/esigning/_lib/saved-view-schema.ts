import { z } from "zod";
import { ENVELOPE_TAB_KEYS } from "@/server/esigning/envelope-tabs";

export const savedViewSchema = z.object({
  name: z.string().trim().min(1).max(40),
  tab: z.enum(ENVELOPE_TAB_KEYS),
  q: z.string().max(200),
  view: z.enum(["table", "cards"]),
});
export type SavedView = z.infer<typeof savedViewSchema>;

export const MAX_SAVED_VIEWS = 12;
