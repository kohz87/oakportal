import { ownValue } from "@/lib/own-value";
import { countNoun } from "@/lib/labels/count-noun";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import type { LiveQuestion } from "@/lib/live-doc/live-questions";
import { liveSourceText } from "@/lib/live-doc/live-source-text";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { answerMark } from "../_lib/answer-mark";
import type { DeskAsks } from "../_lib/desk-types";
import { recordValue } from "../_lib/record-value";
import type { LiveValues } from "../_lib/set-live-values";
import { LiveAnswer } from "./LiveAnswer";

export interface LiveQuestionsProps {
  asks: DeskAsks;
  live: LiveDocument;
  questions: readonly LiveQuestion[];
  /** The document as it was made, and what the records say, to offer a changed record value back. */
  made: LiveDocument | null;
  record: Readonly<Record<string, string>>;
  /** The questions the page shows a blank for. */
  open: ReadonlySet<string>;
  onChange: (values: LiveValues) => void;
}

// The boxes of these questions, each with where its answer came from and where it is used. The other details of a person
// (an address, an ID number) belong to that person's question, so they have no box of their own here.
export function LiveQuestions({ asks, live, questions, made, record, open, onChange }: LiveQuestionsProps) {
  const { state } = live;
  const specs = liveFieldSpecs(state);
  const { questions: picked } = splitCompanyQuestions(specs);
  const details = new Set(picked.flatMap((question) => (question.type === "person" ? question.details.map((detail) => detail.key) : [])));
  return questions
    .filter((one) => !details.has(one.key))
    .map(({ key, places, decides }) => {
      const field = state.fields[key]!;
      const question = picked.find((one) => one.key === key) ?? null;
      const markOf = (one: string) => answerMark(open, one, ownValue(state.fields, one)?.value ?? "", ownValue(asks.problems, one));
      const lacks = question?.type === "person" ? question.details.filter((detail) => open.has(detail.key)).map((detail) => state.fields[detail.key]?.label ?? detail.label) : [];
      const blank = field.value.trim() === "" ? (field.optional ? "Not needed" : "No answer yet") : lacks.length > 0 ? "No answer yet: " + lacks.join(", ") : "";
      const from = field.value.trim() === "" ? "" : asks.sourceText?.(key, field) ?? liveSourceText({ source: field.source, note: field.sourceNote, name: field.byId ? (asks.names[field.byId] ?? null) : null });
      const more = [from, places > 1 ? "used in " + countNoun(places, "place") : "", decides ? "decides a section" : ""].filter(Boolean).join(" · ");
      const hint = (
        <>
          {field.help ? <span className="live-help">{field.help}</span> : null}
          {blank ? <span className={markOf(key) === "open" || lacks.length > 0 ? "live-open" : undefined}>{blank}</span> : null}
          {blank && more ? " · " : ""}
          {more}
        </>
      );
      const back = recordValue(live, key, made, record);
      return (
        <div key={key} className="live-box" data-live-key={key}>
          <LiveAnswer asks={asks} state={state} spec={specs.find((spec) => spec.key === key)!} question={question} name={"live-" + key} hint={hint} markOf={markOf} onChange={onChange} />
          {back && back.value !== field.value ? (
            <p className="foot-note live-links">
              <button type="button" className="live-link" onClick={() => onChange({ [key]: back })}>
                Use the record’s{back.value === "" ? "" : ": " + back.value.replace(/\s*\n\s*/g, ", ")}
              </button>
            </p>
          ) : null}
        </div>
      );
    });
}
