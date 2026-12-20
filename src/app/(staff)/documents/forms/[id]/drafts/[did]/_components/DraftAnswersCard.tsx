import { Card } from "@/components/ui";
import type { FormField } from "@/generated/prisma/client";
import { walkAnswerItems } from "@/server/forms/repeat/walk-answer-items";
import { AnswerItemList, type AnswerListItem } from "../../../../_components/AnswerItemList";
import { ResponseAnswerValue } from "../../../../_components/ResponseAnswerValue";
import { answerDisplay } from "../../../../_lib/answer-display";
import { answerLabel } from "../../../../_lib/answer-label";

// The answers given so far. Read only until the person submits; ID numbers appear as their mask, and a drawn signature as its
// image. A repeating section shows one card per entry.
export function DraftAnswersCard({ fields, answers }: { fields: FormField[]; answers: Record<string, unknown> }) {
  const items: AnswerListItem[] = [];
  for (const item of walkAnswerItems(fields, answers)) {
    if (item.kind === "repeat") {
      if (item.data.entries.length > 0) items.push({ kind: "repeat", data: item.data });
      continue;
    }
    if (answerDisplay(answers[item.field.key], item.field, fields, answers) === "") continue;
    items.push({
      kind: "pair",
      label: answerLabel(fields, item.field.key),
      value: <ResponseAnswerValue field={item.field} value={answers[item.field.key]} fields={fields} answers={answers} />,
    });
  }
  return (
    <Card title="Answers so far" subtitle="Read only until submitted">
      {items.length > 0 ? <AnswerItemList items={items} /> : <p className="foot-note">Nothing has been answered yet.</p>}
    </Card>
  );
}
