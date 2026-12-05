import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { getBuildInfo } from "@/lib/version/get-build-info";
import { getUpdateStatus } from "@/server/updates/get-update-status";
import { AboutPanel } from "./_components/AboutPanel";

export const metadata: Metadata = { title: "About · Oakportal" };

// Which version is running, and whether GitHub has a newer release. Anyone who can open Setup may read it; "Check now" needs the
// Workspace settings permission.
export default async function Page() {
  const ctx = await requireCtx();
  const status = await getUpdateStatus(ctx);
  return (
    <>
      <PageHead breadcrumb="Setup · System" title="About" subtitle="The version you are running and whether a newer one is out" />
      <AboutPanel build={getBuildInfo()} repo={status.repo} check={status.check} canCheck={status.canCheck} />
    </>
  );
}
