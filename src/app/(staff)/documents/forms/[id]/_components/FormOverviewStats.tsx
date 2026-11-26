import { Stat, StatRow } from "@/components/ui";

export interface FormOverviewStatsProps {
  responses: number;
  questions: number;
  drafts: number;
  formId: string;
}

// The four numbers at the top of the overview. Responses and drafts link to their tabs.
export function FormOverviewStats({ responses, questions, drafts, formId }: FormOverviewStatsProps) {
  return (
    <StatRow min={200}>
      <Stat label="Responses" value={responses} sub="All time" href={"/documents/forms/" + formId + "?tab=responses"} />
      <Stat label="Questions" value={questions} sub="In the builder" href={"/documents/forms/" + formId + "/builder"} />
      <Stat label="Saved drafts" value={drafts} sub="People part way through" href={"/documents/forms/" + formId + "?tab=drafts"} />
    </StatRow>
  );
}
