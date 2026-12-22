import type { Metadata } from "next";
import { Card, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { getSignatureSpecimen } from "@/server/profile/get-signature-specimen";
import { SpecimenPanel } from "./_components/SpecimenPanel";
import { specimenSubtitle } from "./_lib/specimen-subtitle";

export const metadata: Metadata = { title: "Signature specimen · Oakportal" };

// Your own saved signature and initials, each on one card with Type, Draw and Upload. Only you can see and change them. They are kept
// per workspace (the files belong to the workspace's storage and backups), so the page says which workspace this is.
export default async function Page() {
  const ctx = await requireCtx();
  const [specimen, firm] = await Promise.all([getSignatureSpecimen(ctx), getWorkspaceFirm(ctx.workspaceId)]);
  return (
    <>
      <PageHead
        back="/"
        breadcrumb="Profile"
        title="Signature specimen"
        subtitle="Used to fill your signature fields faster; you are always asked before it is applied"
      />
      <p className="foot-note" role="note">
        {"Saved for the " + (firm.name || "current") + " workspace only. If you work in another workspace too, save your signature there as well."}
      </p>
      <Card className="spec-card" title="Signature" subtitle={specimenSubtitle(specimen.signature, specimen.updatedAt)}>
        <SpecimenPanel kind="signature" label="signature" modes={["type", "draw", "upload"]} image={specimen.signature} initialName={ctx.actorName ?? ""} width={600} height={180} />
      </Card>
      <Card className="spec-card" title="Initials" subtitle={specimenSubtitle(specimen.initials, specimen.updatedAt)}>
        <SpecimenPanel kind="initials" label="initials" modes={["draw", "upload"]} image={specimen.initials} initialName="" width={300} height={180} />
      </Card>
    </>
  );
}
