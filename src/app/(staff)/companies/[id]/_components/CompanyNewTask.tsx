import { requireCtx } from "@/lib/auth/require-ctx";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { NewTaskButton } from "../../../tasks/_components/NewTaskButton";
import { loadPipelineChoices } from "../../../tasks/_lib/load-pipeline-choices";

// The company header's "New task": the Create task dialog opens right here with this company filled in, instead of leaving
// for the Tasks list.
export async function CompanyNewTask({ companyId, companyName, secondary = false }: { companyId: string; companyName: string; secondary?: boolean }) {
  const ctx = await requireCtx();
  const members = await listWorkspaceMembers(ctx);
  const pipelines = await loadPipelineChoices(ctx);
  return (
    <NewTaskButton
      label="New task"
      secondary={secondary}
      companies={null}
      fixedCompany={{ id: companyId, name: companyName }}
      owners={members.map((member) => ({ value: member.id, label: member.name }))}
      pipelines={pipelines.choices}
      defaultPipelineId={pipelines.defaultId}
      defaultOwnerId={members.some((member) => member.id === ctx.userId) ? (ctx.userId ?? undefined) : undefined}
    />
  );
}
