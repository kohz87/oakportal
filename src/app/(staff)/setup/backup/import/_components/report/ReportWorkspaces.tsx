import { switchWorkspaceAction } from "@/app/(staff)/actions/switch-workspace-action";
import { Button, Pill } from "@/components/ui";
import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";
import { overwriteNotice } from "../../_lib/overwrite-notice";
import { WorkspaceModulesTable } from "./WorkspaceModulesTable";

type Workspace = OakcloudImportReport["workspaces"][number];

// Each workspace in the backup, with its verify result (after an import) and its module counts.
export function ReportWorkspaces({ workspaces, dryRun }: { workspaces: readonly Workspace[]; dryRun: boolean }) {
  return (
    <div className="stack">
      {workspaces.map((workspace) => (
        <section key={workspace.id} className="stack">
          <div className="acts">
            <b>{workspace.name}</b>
            <span className="s">{workspace.slug}</span>
            {workspace.verify ? (
              <Pill tone={workspace.verify.passed ? "green" : "red"}>
                {workspace.verify.passed ? "Verified" : "Verification failed"}
              </Pill>
            ) : null}
          </div>
          {workspace.verify ? (
            <span className="s">
              {workspace.verify.summary}
              {workspace.verify.unexpected > 0 ? " Unexpected rows: " + workspace.verify.unexpected + "." : ""}
            </span>
          ) : null}
          {workspace.existed === true ? <p className="s">{overwriteNotice([workspace.name || workspace.slug])}</p> : null}
          {workspace.workspaceId && !dryRun ? (
            <form action={switchWorkspaceAction.bind(null, workspace.workspaceId)}>
              <Button type="submit" variant="primary" size="sm">
                Open workspace
              </Button>
            </form>
          ) : null}
          <WorkspaceModulesTable modules={workspace.modules} />
        </section>
      ))}
    </div>
  );
}
