import { z } from "zod";

// What was typed for each person's questions: section tag, person key, field key, then the text.
export const personAnswersSchema = z.record(z.string().max(200), z.record(z.string().max(200), z.record(z.string().max(100), z.string().max(500))));
