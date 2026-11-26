import { z } from "zod";

export const SPECIMEN_KINDS = ["signature", "initials"] as const;

export const specimenKindSchema = z.enum(SPECIMEN_KINDS);

export type SpecimenKind = z.infer<typeof specimenKindSchema>;

// A drawn or uploaded image, sent as a PNG data URL. The size cap is checked again when it is decoded.
export const saveSpecimenSchema = z.object({
  kind: specimenKindSchema,
  dataUrl: z.string().min(1, "Draw or upload an image.").max(900_000, "The image is too large."),
});

export const removeSpecimenSchema = z.object({ kind: specimenKindSchema });
