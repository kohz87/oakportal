"use client";

import { Card } from "@/components/ui";
import type { SendProblem } from "../actions/send-problem";

export interface ProblemsListProps {
  problems: SendProblem[];
  checked: boolean;
}

// What stops the envelope being sent. Shown as plain sentences, never as an error stack.
export function ProblemsList({ problems, checked }: ProblemsListProps) {
  if (problems.length > 0) {
    return (
      <Card title="Fix before sending" subtitle={problems.length + (problems.length === 1 ? " problem" : " problems")}>
        <ul className="list esg-bare-list">
          {problems.map((problem, index) => (
            <li key={problem.code + index} className="li esg-amber">
              {problem.message}
            </li>
          ))}
        </ul>
      </Card>
    );
  }
  return (
    <p className="foot-note esg-green">
      {checked ? "Ready to send. Every signer has a signature in each document they sign." : "Checking the envelope..."}
    </p>
  );
}
