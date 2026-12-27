"use client";

import { Card } from "@/components/ui";
import { SendWarningsCard } from "../../_components/SendWarningsCard";
import type { SendProblem } from "../actions/send-problem";
import { problemTarget } from "../_lib/problem-target";
import { sendVerdict } from "../_lib/send-verdict";
import { MailOffNote } from "./MailOffNote";

export interface ProblemsListProps {
  problems: SendProblem[];
  checked: boolean;
  /** Email is not set up here. */
  mailOff?: boolean;
  warnings?: string[];
  // Pages where fields overlap: worth a look, but they do not stop sending.
  overlaps?: { documentIndex: number; page: number; message: string }[];
  // Given, a problem with a place to fix it is a button that goes there.
  onFix?: (problem: SendProblem) => void;
  onFixOverlap?: (overlap: { documentIndex: number; page: number }) => void;
}

// What stops the envelope being sent, then what to check that does not stop it. Plain sentences, never an error stack.
export function ProblemsList({ problems, checked, mailOff = false, warnings = [], overlaps = [], onFix, onFixOverlap }: ProblemsListProps) {
  const verdict = sendVerdict({ checked, toCheck: warnings.length + overlaps.length, mailOff });
  return (
    <>
      {mailOff ? <MailOffNote /> : null}
      {problems.length > 0 ? (
        <Card title="Fix before sending" subtitle={problems.length + (problems.length === 1 ? " problem" : " problems")}>
          <ul className="list esg-bare-list">
            {problems.map((problem, index) => (
              <li key={problem.code + index} className="li esg-amber">
                {onFix && problemTarget(problem, { documents: [] }) ? (
                  <button type="button" className="esg-fix" onClick={() => onFix(problem)}>
                    <span>{problem.message}</span>
                    <b>Fix</b>
                  </button>
                ) : (
                  problem.message
                )}
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <p className={verdict.isReady ? "foot-note esg-green" : "foot-note esg-amber"}>{verdict.text}</p>
      )}
      {overlaps.length > 0 ? (
        <Card title="Overlapping fields" subtitle="You can still send">
          <ul className="list esg-bare-list">
            {overlaps.map((overlap) => (
              <li key={overlap.message} className="li esg-amber">
                <button type="button" className="esg-fix" onClick={() => onFixOverlap?.(overlap)}>
                  <span>{overlap.message}</span>
                  <b>Look</b>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <SendWarningsCard warnings={warnings} />
    </>
  );
}
