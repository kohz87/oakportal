import { z } from "zod";
import { findJsonProblem } from "./find-json-problem";

// The same limit as a template's content (MAX_CONTENT_CHARS in src/server/templates/schemas.ts), twice over: a live state can hold parked
// sections beside its values.
export const MAX_JSON_CHARS = 4_000_000;

// JSON from the browser that can be stored and read back the same. Pipe it into the schema of the shape: this check runs first, so the
// shape never walks a value that is too deep or not plain data.
export const storableJsonSchema = z.unknown().superRefine((value, ctx) => {
  const problem = findJsonProblem(value) ?? (JSON.stringify(value).length > MAX_JSON_CHARS ? "The document is too large." : null);
  if (problem) ctx.addIssue({ code: "custom", message: problem });
});
