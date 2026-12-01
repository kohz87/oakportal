import type { Metadata } from "next";
import { Card, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDate } from "@/lib/time/format";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { getSignatureSpecimen } from "@/server/profile/get-signature-specimen";
import { SpecimenPanel } from "./_components/SpecimenPanel";

export const metadata: Metadata = { title: "Signature specimen · Oakportal" };

// Your own saved signature and initials, each on one card with Type, Draw and Upload. Only you can see and change them. They are kept
// per workspace (the files belong to the workspace's storage and backups), so the page says which workspace this is.
export default async function Page() {
  const ctx = await requireCtx();
  const [specimen, firm] = await Promise.all([getSignatureSpecimen(ctx), getWorkspaceFirm(ctx.workspaceId)]);
  const saved = (image: string | null) => (image && specimen.updatedAt ? "Saved · last updated " + formatDate(specimen.updatedAt) : "Not saved yet");
  return (
    <>
      <PageHead
        breadcrumb="Profile"
        title="Signature specimen"
        subtitle="Used to fill your signature fields faster; you are always asked before it is applied"
      />
      <p className="foot-note" role="note">
        {"Saved for the " + (firm.name || "current") + " workspace only. If you work in another workspace too, save your signature there as well."}
      </p>
      <Card className="spec-card" title="Signature" subtitle={saved(specimen.signature)}>
        <SpecimenPanel kind="signature" label="signature" modes={["type", "draw", "upload"]} image={specimen.signature} initialName={ctx.actorName ?? ""} width={600} height={180} />
      </Card>
      <Card className="spec-card" title="Initials" subtitle={saved(specimen.initials)}>
        <SpecimenPanel kind="initials" label="initials" modes={["draw", "upload"]} image={specimen.initials} initialName="" width={300} height={180} />
      </Card>
    </>
  );
}
