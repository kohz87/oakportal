"use client";

import { useRef, useState } from "react";
import { fieldInputValue } from "@/lib/live-doc/field-input-value";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { printFieldValue } from "@/lib/live-doc/print-field-value";
import type { CompanyAnswer, CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { Party } from "@/lib/templates/party/party-types";
import { FeeQuestion } from "../../../../generate/_components/FeeQuestion";
import { FieldInput } from "../../../../generate/_components/FieldInput";
import { PersonQuestion } from "../../../../generate/_components/PersonQuestion";
import { pickLiveAnswerAction } from "../actions/pick-live-answer-action";
import { liveAnswerNow } from "../_lib/live-answer-now";
import type { LiveValues } from "../_lib/set-live-values";
import { typedDetails } from "../_lib/typed-details";
import { typedValue } from "../_lib/typed-value";

const NOBODY: CompanySource = { companyId: "", companyName: "", people: [], contactsHidden: true, fees: null };
const YES_NO = ["Yes", "No"].map((value) => ({ value, label: value }));

export interface LiveAnswerProps {
  documentId: string;
  state: LiveState;
  spec: FieldSpec;
  /** Set when the answer is one of the company's people or fees. */
  question: CompanyQuestion | null;
  /** The document's company; null when it cannot be read, and the answer is typed. */
  source: CompanySource | null;
  /** Unique on the page. */
  name: string;
  hint?: string;
  /** The changed values as they print: the answer, and the other details a person brings. */
  onChange: (values: LiveValues) => void;
}

// The box of one question in a live document, from its type. What is typed stays in the box as typed while the document shows it printed.
export function LiveAnswer({ documentId, state, spec, question, source, name, hint, onChange }: LiveAnswerProps) {
  const value = state.fields[spec.key]!.value;
  // What was put in here, and the value it gave. Once the document says something else (an undo, the other box of this field) that shows.
  const [draft, setDraft] = useState<{ text?: string; answer?: CompanyAnswer; value: string } | null>(null);
  const [contacts, setContacts] = useState<Record<string, Party>>({});
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  const mine = draft?.value === value ? draft : null;

  if (!question) {
    const shown: FieldSpec = spec.type === "boolean" ? { ...spec, type: "choice", choices: YES_NO } : spec;
    const type = (text: string) => {
      const printed = printFieldValue(shown, text).trim() === "" ? "" : printFieldValue(shown, text);
      setDraft({ text, value: printed });
      if (printed !== value) onChange({ [spec.key]: typedValue(printed) });
    };
    return <FieldInput spec={shown} name={name} value={mine?.text ?? fieldInputValue(value, shown.type)} hint={hint} onChange={type} />;
  }

  const answerWith = async (answer: CompanyAnswer, found?: Party) => {
    const ticket = ++latest.current;
    setError(null);
    if (found) setContacts((known) => ({ ...known, [found.key]: found }));
    if ("none" in answer || "text" in answer) {
      const text = "text" in answer ? answer.text : "";
      const printed = question.type === "fee" ? printFieldValue(spec, text) : text;
      // The details of the person before go too, so nobody's address stands beside another name.
      const { values, details } = question.type === "person" ? typedDetails(question, state, { ...answer, text }) : { values: {}, details: undefined };
      setDraft({ answer: "text" in answer && answer.details ? { text, details } : answer, value: printed.trim() === "" ? "" : printed });
      onChange({ [spec.key]: typedValue(printed), ...values });
      return;
    }
    const result = await pickLiveAnswerAction({ documentId, key: spec.key, answer }).catch(() => null);
    if (ticket !== latest.current) return;
    if (!result?.ok) return setError(result?.error ?? "Oakportal could not be reached. Check your connection and choose again.");
    setDraft({ answer, value: result.values[spec.key]?.value ?? "" });
    onChange(result.values);
  };
  const from = source ?? NOBODY;
  const answer = mine?.answer ?? liveAnswerNow(question, state, from);
  return (
    <div className="live-answer">
      {question.type === "person" ? (
        <PersonQuestion question={question} source={from} answer={answer} details={Object.fromEntries(question.details.map(({ key }) => [key, state.fields[key]?.value ?? ""]))} contacts={contacts} name={name} problems={{}} onAnswer={(next, found) => void answerWith(next, found)} />
      ) : (
        <FeeQuestion question={question} source={from} answer={answer} name={name} onAnswer={(next) => void answerWith(next)} />
      )}
      {hint ? <span className="foot-note">{hint}</span> : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
