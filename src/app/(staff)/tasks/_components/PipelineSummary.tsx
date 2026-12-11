import { describePipelineStart } from "../_lib/describe-pipeline-start";
import type { PipelineChoice } from "../_lib/pipeline-choice";

export interface PipelineSummaryProps {
  choice: PipelineChoice | null;
}

// Under the Pipeline field of Create task: the stages in order, what starts now, and that creating the task sends nothing.
export function PipelineSummary({ choice }: PipelineSummaryProps) {
  const summary = describePipelineStart(choice);
  return (
    <div className="stack full">
      {summary.stages.length > 0 ? (
        <ol className="foot-note">
          {summary.stages.map((stage, index) => (
            <li key={index}>{stage}</li>
          ))}
        </ol>
      ) : null}
      <p className="foot-note">{summary.startsNow}</p>
      {summary.sending.map((sentence) => (
        <p key={sentence} className="foot-note">
          {sentence}
        </p>
      ))}
    </div>
  );
}
