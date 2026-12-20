import { z } from "zod";

const LIST_NAME = z.string().trim().min(1).max(120);

// The four inputs of the option-list actions. A name is trimmed and 1 to 120 characters; the CSV is required.
export const createOptionPresetSchema = z.object({ name: LIST_NAME, csv: z.string().min(1) });
export const replaceOptionPresetCsvSchema = z.object({ presetId: z.string().min(1), csv: z.string().min(1) });
export const renameOptionPresetSchema = z.object({ presetId: z.string().min(1), name: LIST_NAME });
export const deleteOptionPresetSchema = z.object({ presetId: z.string().min(1) });
