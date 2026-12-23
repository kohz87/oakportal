import { z } from "zod";
import type { DocumentSeal } from "./document-seal";

// A seal as a page hands it back.
export const documentSealSchema = z.record(z.string().max(500), z.strictObject({ label: z.string().max(400), mark: z.string().max(64).nullable() })) satisfies z.ZodType<DocumentSeal>;
