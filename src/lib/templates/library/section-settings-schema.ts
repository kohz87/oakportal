import type { z } from "zod";
import { sectionAttrsSchema } from "@/lib/templates/sections/oak-node-schemas";

// What a section of the library gives a template to start with. The template keeps its own choice from then on. A rule ("only when …") is not here: it
// names the questions of one template, so it stays there.
export const sectionSettingsSchema = sectionAttrsSchema.pick({ use: true, numbered: true, numberStop: true, pageBreakBefore: true, repeat: true, posts: true }).partial();

export type StoredSectionSettings = z.infer<typeof sectionSettingsSchema>;
export type SectionSettings = Required<Pick<StoredSectionSettings, "use" | "numbered" | "pageBreakBefore" | "repeat">> & { numberStop: boolean; posts: NonNullable<StoredSectionSettings["posts"]> | null };
