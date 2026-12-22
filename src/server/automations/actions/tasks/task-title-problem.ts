import { ANSWER_TITLE_TOKEN, FIXED_TITLE_TOKENS, MAX_TITLE_TEMPLATE_LENGTH, TITLE_TOKEN_PATTERN } from "./title-tokens";

// Why a task title template cannot be used, in plain words, or null when it can. Checked at enable time (a save checks only the length), so a bad name is
// refused before any run. Empty is allowed: the task then takes the pipeline's name.
export function taskTitleProblem(template: string): string | null {
  if (template.length > MAX_TITLE_TEMPLATE_LENGTH) return "The task title can be at most " + MAX_TITLE_TEMPLATE_LENGTH + " characters.";
  for (const match of template.matchAll(TITLE_TOKEN_PATTERN)) {
    const name = match[1]!;
    const known = (FIXED_TITLE_TOKENS as readonly string[]).includes(name) || ANSWER_TITLE_TOKEN.test(name);
    if (!known) {
      return "The task title uses {{" + name + "}}, which is not a name it knows. Use form.title, company.name, pipeline.name or answer.<question key>.";
    }
  }
  return null;
}
