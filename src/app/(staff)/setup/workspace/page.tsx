import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { getEsigningCcEmails } from "@/lib/workspace/get-esigning-cc-emails";
import { getWorkspaceSettings } from "@/server/workspace-settings/get-workspace-settings";
import { AlwaysCcCard } from "./_components/AlwaysCcCard";
import { WorkspaceSettingsForm } from "./_components/WorkspaceSettingsForm";

export const metadata: Metadata = { title: "Workspace settings · Oakportal" };

// The firm name and logo used on forms and generated documents, and the workspace time zone.
export default async function Page() {
  const ctx = await requireCtx();
  const settings = await getWorkspaceSettings(ctx);
  // Read after the settings, which check the permission to see this page.
  const alwaysCc = await getEsigningCcEmails(ctx.workspaceId);
  return (
    <>
      <PageHead
        breadcrumb="Setup · System"
        title="Workspace settings"
        subtitle="Branding used by forms and generated documents"
      />
      <WorkspaceSettingsForm
        name={settings.name} logoFileId={settings.logoFileId} timezone={settings.timezone}
        firmAddress={settings.firmAddress ?? ""}
        firmUen={settings.firmUen ?? ""}
      />
      <AlwaysCcCard emails={alwaysCc} />
    </>
  );
}
