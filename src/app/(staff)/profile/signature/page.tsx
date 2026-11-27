import type { Metadata } from "next";
import { Card, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDate } from "@/lib/time/format";
import { getSignatureSpecimen } from "@/server/profile/get-signature-specimen";
import { SpecimenCard } from "./_components/SpecimenCard";
import { SpecimenMoreMenu } from "./_components/SpecimenMoreMenu";
import { TypedSignatureForm } from "./_components/TypedSignatureForm";

export const metadata: Metadata = { title: "Signature specimen · Oakportal" };

// Your own saved signature. Only you can see and change it. Drawing, uploading and initials sit behind the card's "…".
export default async function Page() {
  const ctx = await requireCtx();
  const specimen = await getSignatureSpecimen(ctx);
  return (
    <>
      <PageHead
        breadcrumb="Profile"
        title="Signature specimen"
        subtitle="Used to fill your signature fields faster; you are always asked before it is applied"
      />
      <Card
        className="spec-card"
        title="Saved signature"
        subtitle={specimen.signature && specimen.updatedAt ? "Last updated " + formatDate(specimen.updatedAt) : "Not saved yet"}
        actions={
          <SpecimenMoreMenu>
            <SpecimenCard kind="signature" title="Signature" image={specimen.signature} width={600} height={180} />
            <SpecimenCard kind="initials" title="Initials" image={specimen.initials} width={300} height={180} />
          </SpecimenMoreMenu>
        }
      >
        <TypedSignatureForm initialName={ctx.actorName ?? ""} image={specimen.signature} />
      </Card>
    </>
  );
}
