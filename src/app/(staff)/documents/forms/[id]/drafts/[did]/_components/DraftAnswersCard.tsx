import { Card, KeyValue } from "@/components/ui";
import type { FormField } from "@/generated/prisma/client";
import { answerDisplay } from "../../../../_lib/answer-display";
import { answerLabel } from "../../../../_lib/answer-label";

// The answers given so far. Read only until the person submits; ID numbers appear as their mask.
export function DraftAnswersCard({ fields, answers }: { fields: FormField[]; answers: Record<string, unknown> }) {
  const pairs = fields
    .filter((field) => answerDisplay(answers[field.key], field, fields) !== "")
    .map((field) => [answerLabel(fields, field.key), answerDisplay(answers[field.key], field, fields)] as const);
  return (
    <Card title="Answers so far" subtitle="Read only until submitted">
      {pairs.length > 0 ? <KeyValue pairs={pairs} /> : <p className="foot-note">Nothing has been answered yet.</p>}
    </Card>
  );
}
