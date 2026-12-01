import { ConfirmActionButton } from "../../_shared/ConfirmActionButton";
import { stageCountText } from "../_lib/stage-count-text";
import { publishPipelineAction } from "../actions/publish-pipeline-action";

export interface PublishVersionButtonProps {
  versionId: string;
  version: number;
  stageCount: number;
}

// Publish on a draft: asks first, because a published version never changes. With no stages it is off, and says why.
export function PublishVersionButton({ versionId, version, stageCount }: PublishVersionButtonProps) {
  return (
    <ConfirmActionButton
      label={"Publish version " + version}
      action={publishPipelineAction}
      fields={{ versionId }}
      variant="primary"
      title={"Publish version " + version + "?"}
      confirmLabel="Publish"
      blockedReason={stageCount === 0 ? "Add at least one stage before publishing." : undefined}
    >
      <p>
        Published versions never change. New tasks start on version {version}; tasks already running keep the version they started on. To
        change it later you open a new draft.
      </p>
      <p className="foot-note">This version has {stageCountText(stageCount)}.</p>
    </ConfirmActionButton>
  );
}
