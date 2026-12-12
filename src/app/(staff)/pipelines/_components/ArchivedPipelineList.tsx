import { Card, EmptyState, Pill } from "@/components/ui";
import { unarchivePipelineAction } from "../actions/unarchive-pipeline-action";
import { PipelineActionButton } from "./PipelineActionButton";

export interface ArchivedPipelineListProps {
  pipelines: { id: string; name: string; description: string | null }[];
  canUpdate: boolean;
}

// Archived pipelines: hidden from the pickers, kept for tasks already on them. Unarchive brings one back.
export function ArchivedPipelineList({ pipelines, canUpdate }: ArchivedPipelineListProps) {
  if (pipelines.length === 0) return <EmptyState title="No archived pipelines" description="Archived pipelines appear here." />;
  return (
    <div className="grid min-280">
      {pipelines.map((pipeline) => (
        <Card
          key={pipeline.id}
          title={pipeline.name}
          subtitle={pipeline.description ?? undefined}
          actions={
            <span className="acts">
              <Pill tone="grey">Archived</Pill>
              {canUpdate ? <PipelineActionButton action={unarchivePipelineAction} pipelineId={pipeline.id} label="Unarchive" /> : null}
            </span>
          }
        />
      ))}
    </div>
  );
}
