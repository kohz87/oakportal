import { DrawerHead, EmptyState, type SelectOption } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { getDeadline } from "@/server/deadlines/get-deadline";
import { DeadlineDetail } from "./DeadlineDetail";

// Loads one deadline for the drawer. A stale or foreign id shows a plain message instead of an error page.
export async function DeadlineDrawerBody({ deadlineId, backHref }: { deadlineId: string; backHref: string }) {
  const ctx = await requireCtx();
  let detail: Awaited<ReturnType<typeof getDeadline>>;
  try {
    detail = await getDeadline(ctx, { deadlineId });
  } catch (err) {
    if (err instanceof AppError) {
      return (
        <>
          <DrawerHead title="Deadline" />
          <EmptyState title="Deadline not found" description={err.message} />
        </>
      );
    }
    throw err;
  }
  const members = await listWorkspaceMembers(ctx);
  const owners: SelectOption[] = members.map((member) => ({ value: member.id, label: member.name }));
  return <DeadlineDetail detail={detail} owners={owners} backHref={backHref} />;
}
