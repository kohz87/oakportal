import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import { personAnswersSchema } from "./person-answers-schema";

// The answers about each person kept with a batch item (configuration.personAnswers). None when there are none, or they are damaged.
export function itemPersonAnswers(configuration: unknown): OakDocPersonAnswers {
  if (typeof configuration !== "object" || configuration === null || Array.isArray(configuration)) return {};
  const parsed = personAnswersSchema.safeParse((configuration as { personAnswers?: unknown }).personAnswers ?? {});
  return parsed.success ? parsed.data : {};
}
