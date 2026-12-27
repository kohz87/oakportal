"use client";

import { ownValue } from "@/lib/own-value";
import { useRef, useState, type ReactNode } from "react";
import { fieldInputValue } from "@/lib/live-doc/field-input-value";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { printFieldValue } from "@/lib/live-doc/print-field-value";
import type { CompanyAnswer, CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { EFFECTIVE_DATE_KEY, isSigningWords, ON_SIGNING } from "@/lib/templates/agreement/is-signing-words";
import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { Party } from "@/lib/templates/party/party-types";
import { FeeQuestion } from "../../generate/_components/FeeQuestion";
import { FieldInput } from "../../generate/_components/FieldInput";
import { PersonQuestion } from "../../generate/_components/PersonQuestion";
import { AgreementDateNote } from "./AgreementDateNote";
import type { AnswerMark } from "../_lib/answer-mark";
import type { DeskAsks } from "../_lib/desk-types";
import { liveAnswerNow } from "../_lib/live-answer-now";
import type { LiveValues } from "../_lib/set-live-values";
import { typedDetails } from "../_lib/typed-details";
import { typedValue } from "../_lib/typed-value";

const NOBODY: CompanySource = { companyId: "", companyName: "", people: [], contactsHidden: true, fees: null };

export interface LiveAnswerProps {
  asks: DeskAsks;
  state: LiveState;
  spec: FieldSpec;
  /** Set when the answer is one of the company's people or fees. */
  question: CompanyQuestion | null;
  /** Unique on the page. */
  name: string;
  hint?: ReactNode;
  /** How this question and those it brings along stand, by key, beside the page. */
  markOf?: (key: string) => AnswerMark;
  /** The changed values as they print: the answer, and the other details a person brings. */
  onChange: (values: LiveValues) => void;
}

// The box of one question in a live document, from its type. What is typed stays in the box as typed while the document shows it printed.
export function LiveAnswer({ asks, state, spec, question, name, hint, markOf, onChange }: LiveAnswerProps) {
  const value = state.fields[spec.key]!.value;
  // What was put in here, and the value it gave. Once the document says something else (an undo, the other box of this field) that shows.
  const [draft, setDraft] = useState<{ text?: string; answer?: CompanyAnswer; value: string; isBack?: boolean } | null>(null);
  const [found, setFound] = useState<Record<string, Party>>({});
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  const mine = draft?.value === value ? draft : null;

  const { source, sourceNote } = state.fields[spec.key]!;
  const isEffectiveDate = spec.key === EFFECTIVE_DATE_KEY;
  // The agreement names no day. Still so while something else is typed, and said again once the box is blank.
  const isOnSigning = isEffectiveDate && sourceNote === ON_SIGNING;
  // The agreement gives a day, which leaves no room for a blank or the words: Save puts it in (save-live-document.ts).
  const instead = isEffectiveDate && asks.dateInstead && (value === "" || (asks.dateInstead.forWords && isSigningWords(value))) ? asks.dateInstead.text + ". Save puts that in." : null;
  // Without a Save it is in the document already, while the box may stay blank for another answer.
  const agreed = ownValue(asks.agreed, spec.key);
  const back = mine?.isBack && agreed ? agreed.text + ", so the document prints that." : null;
  const says = back ?? instead ?? (isOnSigning && value === "" ? "The agreement says: " + ON_SIGNING : null);
  const day = isEffectiveDate && (source === "person" || source === "batch") ? isoFromText(value) : null;

  if (!question) {
    const type = (text: string) => {
      const printed = printFieldValue(spec, text).trim() === "" ? "" : printFieldValue(spec, text);
      if (agreed?.value && (printed === "" || (agreed.forWords && isSigningWords(printed)))) {
        const { value: given, sourceNote: note } = agreed;
        setDraft({ text: printed === "" ? "" : fieldInputValue(given, spec.type), value: given, isBack: true });
        if (given !== value || source !== "agreement") onChange({ [spec.key]: { value: given, source: "agreement", sourceNote: note, idKey: null } });
        return;
      }
      setDraft({ text, value: printed });
      if (printed !== value) onChange({ [spec.key]: { ...typedValue(printed), sourceNote: isOnSigning ? ON_SIGNING : null } });
    };
    const box = <FieldInput spec={spec} name={name} value={mine?.text ?? fieldInputValue(value, spec.type)} problem={ownValue(asks.problems, spec.key)} hint={says ? <><span className="live-help">{says}</span>{hint}</> : hint} mark={markOf?.(spec.key)} onChange={type} />;
    if (!day || !asks.agreementDate) return box;
    return (
      <>
        {box}
        <AgreementDateNote day={day} agreement={asks.agreementDate} />
      </>
    );
  }

  const answerWith = async (answer: CompanyAnswer, party?: Party) => {
    const ticket = ++latest.current;
    setError(null);
    if (party) {
      setFound((known) => ({ ...known, [party.key]: party }));
      asks.onFound?.(party);
    }
    if ("none" in answer || "text" in answer) {
      const text = "text" in answer ? answer.text : "";
      const printed = question.type === "fee" ? printFieldValue(spec, text) : text;
      // The details of the person before go too, so nobody's address stands beside another name.
      const { values, details } = question.type === "person" ? typedDetails(question, state, { ...answer, text }) : { values: {}, details: undefined };
      setDraft({ answer: "text" in answer && answer.details ? { text, details } : answer, value: printed.trim() === "" ? "" : printed });
      onChange({ [spec.key]: typedValue(printed), ...values });
      return;
    }
    const result = await asks.reader.answer(spec.key, answer).catch(() => null);
    if (ticket !== latest.current) return;
    if (!result?.ok) return setError(result?.error ?? "Oakportal could not be reached. Check your connection and choose again.");
    setDraft({ answer, value: ownValue(result.values, spec.key)?.value ?? "" });
    onChange(result.values);
  };
  const from = asks.source ?? NOBODY;
  const answer = mine?.answer ?? asks.answerOf?.(spec.key) ?? liveAnswerNow(question, state, from);
  const problems = asks.problems ?? {};
  return (
    <div className="live-answer">
      {question.type === "person" ? (
        <PersonQuestion question={question} source={from} answer={answer} details={Object.fromEntries(question.details.map(({ key }) => [key, state.fields[key]?.value ?? ""]))} contacts={{ ...asks.contacts, ...found }} name={name} problems={problems} markOf={markOf} onAnswer={(next, party) => void answerWith(next, party)} />
      ) : (
        <FeeQuestion question={question} source={from} answer={answer} name={name} problem={ownValue(problems, question.key)} mark={markOf?.(question.key)} onAnswer={(next) => void answerWith(next)} />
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
