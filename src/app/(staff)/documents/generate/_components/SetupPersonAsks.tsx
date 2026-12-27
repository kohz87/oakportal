import { ownValue } from "@/lib/own-value";
import type { Party } from "@/lib/templates/party/party-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { answerMark } from "../../_live/_lib/answer-mark";
import { personFieldsAsked } from "../_lib/person-fields-asked";
import { PersonAnswerBoxes } from "./PersonAnswerBoxes";

export interface SetupPersonAsksProps {
  section: PersonQuestionSection;
  party: Pick<Party, "key" | "corporate">;
  answers: Readonly<Record<string, string>>;
  /** What is wrong, by the key the server tells it under: list, person and question, a line each. */
  problems: Readonly<Record<string, string>>;
  /** What the page shows a blank for with this person, by the names of the fields ("item.shares"). */
  open: ReadonlySet<string>;
  onAnswer: (field: string, value: string) => void;
}

// What one listed person is asked, under their switch. A blank answer is told only once something was typed there, so putting someone in does not turn their empty boxes red.
export function SetupPersonAsks({ section, party, answers, problems, open, onAnswer }: SetupPersonAsksProps) {
  const fields = personFieldsAsked(section.fields, party);
  const wrong = Object.fromEntries(fields.flatMap(({ key }) => {
    const problem = problems[[section.section, party.key, key].join("\n")];
    return problem && (ownValue(answers, key) ?? "").trim() !== "" ? [[key, problem]] : [];
  }));
  return <PersonAnswerBoxes fields={fields} answers={answers} idPrefix={"asks-" + (section.section + "-" + party.key).replace(/[^a-z0-9]/gi, "-") + "-"} problems={wrong} markOf={(key) => answerMark(open, "item." + key, ownValue(answers, key) ?? "", ownValue(wrong, key))} onAnswer={onAnswer} />;
}
