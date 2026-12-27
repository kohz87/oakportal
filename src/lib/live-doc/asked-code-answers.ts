import { listCodeAnswers, type CodeAnswer } from "./list-code-answers";
import type { LiveDocument } from "./live-document";
import { liveQuestions } from "./live-questions";
import { repeatedSections } from "./people/repeated-sections";

// Those of listCodeAnswers that are asked now. An answer of a section that is off prints nothing and has no box, so it stops nothing until its section comes on.
export function askedCodeAnswers(live: LiveDocument): CodeAnswer[] {
  const found = listCodeAnswers(live.state);
  if (found.length === 0) return found;
  const { questions, details } = liveQuestions(live);
  const keys = new Set([...questions, ...details].map(({ key }) => key));
  const isListed = (list: string) => {
    const sections = repeatedSections(live.state, list);
    return sections.length === 0 || sections.some(({ attrs }) => live.state.sections[attrs.id]!.on);
  };
  return found.filter(({ key, person }) => (person ? isListed(person.list) : keys.has(key)));
}
