import { Stat, StatRow } from "@/components/ui";

export interface FormOverviewStatsProps {
  responses: number;
  completion: number | null;
  drafts: number;
  formId: string;
}

// The four numbers at the top of the overview. Responses and drafts link to their tabs. Average time is not recorded yet.
export function FormOverviewStats({ responses, completion, drafts, formId }: FormOverviewStatsProps) {
  return (
    <StatRow min={200}>
      <Stat label="Responses" value={responses} sub="All time" href={"/documents/forms/" + formId + "?tab=responses"} />
      <Stat label="Completion" value={completion === null ? "–" : completion + "%"} sub="Started and finished" />
      <Stat label="Saved drafts" value={drafts} sub="People part way through" href={"/documents/forms/" + formId + "?tab=drafts"} />
      <Stat label="Average time" value="–" sub="Not recorded yet" />
    </StatRow>
  );
}
