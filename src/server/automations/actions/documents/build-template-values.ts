import { ownValue } from "@/lib/own-value";
import type { Ctx } from "@/lib/ctx/types";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { ValidationError } from "@/lib/errors";
import { parsePlaceholderSource } from "./parse-placeholder-source";
import { readAnswerTexts } from "./read-answer-texts";

export interface BuiltTemplateValues {
  // The value for each placeholder that has one.
  values: Record<string, string>;
  // The placeholders whose source gave nothing (for example a question with no answer yet).
  missing: string[];
}

// The values for the template placeholders, from each placeholder's source: a form answer (only for a submitted response), a fixed text, or
// today's date in Singapore. An unreadable source is refused. Reads only.
export async function buildTemplateValues(
  ctx: Ctx,
  input: { sources: Readonly<Record<string, string>>; subject: { id: string; trigger: string }; now: Date },
): Promise<BuiltTemplateValues> {
  const values: Record<string, string> = {};
  const missing: string[] = [];
  let answers: Record<string, string> | null = null;
  for (const [placeholder, text] of Object.entries(input.sources)) {
    const source = parsePlaceholderSource(text);
    if (!source) throw new ValidationError("The source for " + placeholder + " is not valid. Choose it again in the step.");
    if (source.kind === "const") values[placeholder] = source.text;
    else if (source.kind === "today") values[placeholder] = singaporeDayKey(input.now);
    else {
      if (input.subject.trigger !== "FORM_SUBMITTED") {
        throw new ValidationError("Taking " + placeholder + " from a form answer only works when a response is submitted. Choose another source.");
      }
      answers ??= await readAnswerTexts(ctx, input.subject.id);
      const answer = ownValue(answers, source.key) ?? "";
      if (answer === "") missing.push(placeholder);
      else values[placeholder] = answer;
    }
  }
  return { values, missing };
}
