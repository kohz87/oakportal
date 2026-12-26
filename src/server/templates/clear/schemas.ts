import { z } from "zod";

const ids = z.array(z.string().min(1).max(64)).max(5000).default([]);

// Which templates and sections, by id.
export const recordIdsSchema = z.object({ templateIds: ids, sectionIds: ids }).refine((one) => one.templateIds.length + one.sectionIds.length > 0, { message: "Choose what to move first." });

export const CLEAR_WORD = "REMOVE";

// go: exactly what the person was shown as going. The word is typed by hand.
export const clearTemplatesSchema = z.object({ go: recordIdsSchema, word: z.string().trim().refine((text) => text === CLEAR_WORD, { message: "Type " + CLEAR_WORD + " to go on." }) });

export const binGroupSchema = z.object({ groupId: z.string().min(1).max(64) });
