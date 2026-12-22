import { MAX_TITLE_TEMPLATE_LENGTH, TITLE_TOKEN_PATTERN } from "./title-tokens";

// Fills a task title template from the values the step read. A name with no value is left blank, then the spaces are tidied. Line breaks
// are removed (a title is one line). An empty result takes the fallback (the pipeline's name). Pure.
export function renderTaskTitle(template: string, values: Readonly<Record<string, string>>, fallback: string): string {
  const filled = template.replace(TITLE_TOKEN_PATTERN, (_whole, name: string) => values[name] ?? "");
  const oneLine = filled.replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim().slice(0, MAX_TITLE_TEMPLATE_LENGTH).trim();
  return oneLine !== "" ? oneLine : fallback.slice(0, MAX_TITLE_TEMPLATE_LENGTH);
}
