"use client";

import { Card } from "@/components/ui";
import { SendWarningsCard } from "../../_components/SendWarningsCard";
import type { SendProblem } from "../actions/send-problem";

export interface ProblemsListProps {
  problems: SendProblem[];
  checked: boolean;
  warnings?: string[];
}

// What stops the envelope being sent, then what to check that does not stop it. Plain sentences, never an error stack.
export function ProblemsList({ problems, checked, warnings = [] }: ProblemsListProps) {
  return (
    <>
      {problems.length > 0 ? (
        <Card title="Fix before sending" subtitle={problems.length + (problems.length === 1 ? " problem" : " problems")}>
          <ul className="list esg-bare-list">
            {problems.map((problem, index) => (
              <li key={problem.code + index} className="li esg-amber">
                {problem.message}
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <p className="foot-note esg-green">
          {checked ? "Ready to send. Every signer has a signature in each document they sign." : "Checking the envelope..."}
        </p>
      )}
      <SendWarningsCard warnings={warnings} />
    </>
  );
}
