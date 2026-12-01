import { Stat, StatRow } from "@/components/ui";

export interface FormOverviewStatsProps {
  responses: number;
  completion: number | null;
  drafts: number;
  /** How many browser sessions opened the public link. */
  views: number;
  formId: string;
}

// The numbers at the top of the overview. Responses and drafts link to their tabs. Average time is not recorded yet.
export function FormOverviewStats({ responses, completion, drafts, views, formId }: FormOverviewStatsProps) {
  return (
    <StatRow min={150}>
      <Stat label="Link views" value={views} sub="People who opened the link" />
      <Stat label="Responses" value={responses} sub="All time" href={"/documents/forms/" + formId + "?tab=responses"} />
      <Stat label="Completion" value={completion === null ? "–" : completion + "%"} sub="Of everyone who opened the link" />
      <Stat label="Saved drafts" value={drafts} sub="People part way through" href={"/documents/forms/" + formId + "?tab=drafts"} />
      <Stat label="Average time" value="–" sub="Not recorded yet" />
    </StatRow>
  );
}
