import { z } from "zod";
import { sectionIdSchema } from "./oak-node-schemas";

const id = z.string().min(1).max(64).regex(/^[A-Za-z0-9]/);
const ofTemplates = z.record(id, z.record(sectionIdSchema, z.boolean()));

// The sections a person ticked or unticked for a batch: once for every company, and again for a company that differs. By template, then
// section; companies first by company. A section that is not named follows its rule and default.
export const batchSectionTicksSchema = z.object({ batch: ofTemplates.default({}), companies: z.record(id, ofTemplates).default({}) });

export type BatchSectionTicks = z.infer<typeof batchSectionTicksSchema>;
export const NO_SECTION_TICKS: BatchSectionTicks = { batch: {}, companies: {} };
