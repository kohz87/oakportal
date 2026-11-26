import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { getWorkspaceSettings } from "@/server/workspace-settings/get-workspace-settings";
import { RemoveLogoButton } from "./_components/RemoveLogoButton";
import { WorkspaceSettingsForm } from "./_components/WorkspaceSettingsForm";

export const metadata: Metadata = { title: "Workspace settings · Oakportal" };

// The firm name and logo used on forms and generated documents, and the workspace time zone.
export default async function Page() {
  const ctx = await requireCtx();
  const settings = await getWorkspaceSettings(ctx);
  return (
    <>
      <PageHead
        breadcrumb="Setup · System"
        title="Workspace settings"
        subtitle="Name, address, UEN and logo used by forms and generated documents"
      />
      <WorkspaceSettingsForm
        name={settings.name} logoFileId={settings.logoFileId} timezone={settings.timezone}
        firmAddress={settings.firmAddress ?? ""}
        firmUen={settings.firmUen ?? ""}
      />
      <div style={{ maxWidth: 720, marginTop: 12 }}>
        <RemoveLogoButton disabled={!settings.logoFileId} />
      </div>
    </>
  );
}
