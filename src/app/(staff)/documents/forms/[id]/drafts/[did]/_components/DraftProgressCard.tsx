import { Card, ListRow, Pill } from "@/components/ui";
import type { FormField } from "@/generated/prisma/client";
import { isAnswerable } from "@/server/forms/answerable-types";

export interface DraftProgressCardProps {
  fields: FormField[];
  answers: Record<string, unknown>;
  progress: number;
}

// Each question with whether it is answered yet, and the overall share done.
export function DraftProgressCard({ fields, answers, progress }: DraftProgressCardProps) {
  const questions = fields.filter((field) => isAnswerable(field.type));
  return (
    <Card title="Progress" subtitle={progress + "% of questions answered"}>
      <div className="list">
        {questions.map((field) => {
          const value = answers[field.key];
          const done = Array.isArray(value) ? value.length > 0 : typeof value === "string" && value.trim() !== "";
          return (
            <ListRow
              key={field.id}
              title={field.label ?? field.key}
              subtitle={field.isRequired ? "Required" : "Optional"}
              right={<Pill tone={done ? "green" : "grey"}>{done ? "Answered" : "Not yet"}</Pill>}
            />
          );
        })}
      </div>
    </Card>
  );
}
