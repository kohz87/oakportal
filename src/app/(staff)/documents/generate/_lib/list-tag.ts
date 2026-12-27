import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";

// The name the answers keep a live document's list of people under ("repeat.contacts.zz-agents" for repeat.contacts.zz_agents, see liveListName; an agreement's lists have the same name in both), or null for a
// list nobody is picked for.
export function listTag(lists: readonly Pick<PersonQuestionSection, "section">[], list: string): string | null {
  if (isAgreementRepeat(listRepeat(list))) return list;
  return lists.find(({ section }) => section.replaceAll("-", "_").replaceAll("+", "__") === list)?.section ?? null;
}
