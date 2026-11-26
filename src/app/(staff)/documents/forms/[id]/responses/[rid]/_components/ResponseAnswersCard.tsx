import { Card, KeyValue } from "@/components/ui";
import type { FormField } from "@/generated/prisma/client";
import { answerDisplay } from "../../../../_lib/answer-display";
import { answerLabel } from "../../../../_lib/answer-label";

export interface ResponseAnswersCardProps {
  fields: FormField[];
  answers: Record<string, unknown>;
}

// Every answer in question order. ID numbers appear as their stored mask only.
export function ResponseAnswersCard({ fields, answers }: ResponseAnswersCardProps) {
  const pairs = fields
    .filter((field) => answers[field.key] !== undefined && answers[field.key] !== null)
    .map((field) => [answerLabel(fields, field.key), answerDisplay(answers[field.key])] as const);
  return (
    <Card title="Answers" subtitle="As submitted">
      {pairs.length > 0 ? <KeyValue pairs={pairs} /> : <p className="foot-note">No answers were given.</p>}
    </Card>
  );
}
