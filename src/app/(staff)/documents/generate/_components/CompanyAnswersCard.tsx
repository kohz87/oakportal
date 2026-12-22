"use client";

import { Card } from "@/components/ui/Card";
import type { CompanyAnswer, CompanyAnswers, CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { Party } from "@/lib/templates/party/party-types";
import type { ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import type { CompanyAnswerProblem } from "../_lib/company-answer-state";
import { FeeQuestion } from "./FeeQuestion";
import { PersonQuestion } from "./PersonQuestion";

export interface CompanyAnswersCardProps {
  /** The questions one company answers for itself, given its sections. */
  questionsOf: (companyId: string) => CompanyQuestion[];
  /** False when no company is asked anything. */
  asked: boolean;
  sources: CompanySource[];
  answers: CompanyAnswers;
  contacts: Readonly<Record<string, Party>>;
  problems: CompanyAnswerProblem[];
  /** What the server found about each company, with the details of the people picked for it. */
  details: ConfigureDetails;
  loading: boolean;
  error: string | null;
  onAnswer: (companyId: string, key: string, answer: CompanyAnswer, found?: Party) => void;
}

// The questions each company answers for itself: who, and which fee, from its own record. One block per company that is
// asked something. Nothing shows when none is.
export function CompanyAnswersCard({ questionsOf, asked, sources, answers, contacts, problems, details, loading, error, onAnswer }: CompanyAnswersCardProps) {
  if (!asked) return null;
  return (
    <Card id="company-answers" title="For each company" subtitle="People and fees come from each company's own record">
      {loading ? <p className="sub">Loading people and fees…</p> : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {sources.map((source) => {
        const questions = questionsOf(source.companyId);
        if (questions.length === 0) return null;
        const own = Object.fromEntries(problems.filter((problem) => problem.companyId === source.companyId).map((problem) => [problem.key, problem.message]));
        return (
          <section key={source.companyId} className="people-block" aria-label={source.companyName}>
            <h3 className="people-heading">{source.companyName}</h3>
            {questions.map((question) => {
              const common = {
                source,
                answer: answers[source.companyId]?.[question.key],
                name: "company-" + source.companyId + "-" + question.key,
                onAnswer: (answer: CompanyAnswer, found?: Party) => onAnswer(source.companyId, question.key, answer, found),
              };
              return question.type === "person" ? (
                <PersonQuestion key={question.key} question={question} details={details[source.companyId]?.people ?? {}} contacts={contacts} problems={own} {...common} />
              ) : (
                <FeeQuestion key={question.key} question={question} problem={own[question.key]} {...common} />
              );
            })}
          </section>
        );
      })}
    </Card>
  );
}
