import { Card, EmptyState } from "@/components/ui";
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
          subtitle={pipeline.description ?? "Archived"}
          actions={canUpdate ? <PipelineActionButton action={unarchivePipelineAction} pipelineId={pipeline.id} label="Unarchive" /> : undefined}
        >
          <p className="mut">Tasks already on this pipeline keep working. It is not offered for new tasks.</p>
        </Card>
      ))}
    </div>
  );
}
