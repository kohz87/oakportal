import { Card } from "@/components/ui/Card";
import { countNoun } from "@/lib/labels/count-noun";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import type { LiveQuestion } from "@/lib/live-doc/live-questions";
import { liveSourceText } from "@/lib/live-doc/live-source-text";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import type { LiveValues } from "../_lib/set-live-values";
import { LiveAnswer } from "./LiveAnswer";

export interface LiveQuestionsProps {
  documentId: string;
  state: LiveState;
  /** True when the document lists sections to tick. */
  sectioned: boolean;
  questions: readonly LiveQuestion[];
  source: CompanySource | null;
  /** The names of the people who set the values, by user id. */
  names: Readonly<Record<string, string>>;
  onChange: (values: LiveValues) => void;
}

// The questions the sections in the document need, each with where its answer came from and where it is used. The other details of a person
// (an address, an ID number) belong to that person's question, so they have no box of their own here.
export function LiveQuestions({ documentId, state, sectioned, questions, source, names, onChange }: LiveQuestionsProps) {
  const specs = liveFieldSpecs(state);
  const { questions: picked } = splitCompanyQuestions(specs);
  const details = new Set(picked.flatMap((question) => (question.type === "person" ? question.details.map((detail) => detail.key) : [])));
  const asked = questions.filter((one) => !details.has(one.key));
  if (asked.length === 0) return null;
  return (
    <Card title="Questions" subtitle={sectioned ? "Only what the ticked sections need." : "Change an answer and the document follows."}>
      <div className="live-questions">
        {asked.map(({ key, places, decides }) => {
          const field = state.fields[key]!;
          const from = field.value === "" ? "No answer yet" : liveSourceText({ source: field.source, note: field.sourceNote, name: field.byId ? (names[field.byId] ?? null) : null });
          const hint = [from, places > 0 ? "used in " + countNoun(places, "place") : "", decides ? "decides a section" : ""].filter(Boolean).join(" · ");
          return (
            <LiveAnswer
              key={key}
              documentId={documentId}
              state={state}
              spec={specs.find((spec) => spec.key === key)!}
              question={picked.find((question) => question.key === key) ?? null}
              source={source}
              name={"live-" + key}
              hint={hint}
              onChange={onChange}
            />
          );
        })}
      </div>
    </Card>
  );
}
