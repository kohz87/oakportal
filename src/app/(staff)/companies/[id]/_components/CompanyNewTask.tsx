import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { listPipelines } from "@/server/pipelines/list-pipelines";
import { NewTaskButton } from "../../../tasks/_components/NewTaskButton";

// The company header's "New task": the Create task dialog opens right here with this company filled in, instead of leaving
// for the Tasks list.
export async function CompanyNewTask({ companyId, companyName }: { companyId: string; companyName: string }) {
  const ctx = await requireCtx();
  const members = await listWorkspaceMembers(ctx);
  const pipelines = await listPipelines(ctx, {}).catch((err: unknown) => {
    if (err instanceof PermissionError) return [];
    throw err;
  });
  return (
    <NewTaskButton
      label="New task"
      companies={null}
      fixedCompany={{ id: companyId, name: companyName }}
      owners={members.map((member) => ({ value: member.id, label: member.name }))}
      pipelines={pipelines.flatMap((pipeline) => (pipeline.liveVersion ? [{ value: pipeline.liveVersion.id, label: pipeline.name }] : []))}
      defaultOwnerId={members.some((member) => member.id === ctx.userId) ? (ctx.userId ?? undefined) : undefined}
    />
  );
}
