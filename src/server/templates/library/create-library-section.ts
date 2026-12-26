import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { newLibrarySection } from "@/lib/templates/library/new-library-section";
import { sectionSettingsSchema } from "@/lib/templates/library/section-settings-schema";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { createPartialFromName } from "../create-partial-from-name";
import { PARTIAL_CATEGORIES } from "../schemas";

const inputSchema = z.object({
  name: z.string().trim().min(1, "Give the section a name.").max(200),
  category: z.enum(PARTIAL_CATEGORIES),
  wording: z.string().max(100_000).default(""),
  use: sectionSettingsSchema.shape.use,
});

// Adds a section to the library from the "Add section" dialog: its name, kind, wording and how it starts in a template.
export async function createLibrarySection(ctx: Ctx, input: unknown): Promise<{ id: string; name: string }> {
  const { name, category, wording, use } = parseOrThrow(inputSchema, input);
  const { header, doc } = newLibrarySection({ name, category, wording });
  const { value } = await createPartialFromName(ctx, name, { category, header: header ?? undefined, contentJson: doc, settings: { use } });
  return { id: value.id, name: value.name };
}
