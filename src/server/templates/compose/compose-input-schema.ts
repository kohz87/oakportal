import { z } from "zod";
import { COMPOSE_MODES } from "@/lib/templates/compose/compose-types";

const templateId = z.string().min(1).max(64);

// What the New from sections screen sends. version is the one the screen showed: a part is named by its place, which only holds for that version.
export const composeInputSchema = z.object({
  name: z.string().trim().min(1, "Give the template a name.").max(200),
  picks: z
    .array(z.object({ templateId, version: z.int().min(1), piece: z.int().min(0), mode: z.enum(COMPOSE_MODES) }))
    .min(1, "Pick at least one section.")
    .max(200)
    .refine((picks) => new Set(picks.map((pick) => pick.templateId + ":" + pick.piece)).size === picks.length, "A section is picked twice."),
  // For a question the picked sections ask in different ways: the template whose way is used.
  answers: z.array(z.object({ key: z.string().min(1).max(200), templateId })).max(500),
});
