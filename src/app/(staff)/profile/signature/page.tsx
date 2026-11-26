import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { getSignatureSpecimen } from "@/server/profile/get-signature-specimen";
import { SpecimenCard } from "./_components/SpecimenCard";

export const metadata: Metadata = { title: "Signature specimen · Oakportal" };

// Your own saved signature and initials. Only you can see and change them.
export default async function Page() {
  const ctx = await requireCtx();
  const specimen = await getSignatureSpecimen(ctx);
  return (
    <>
      <PageHead
        breadcrumb="Profile"
        title="Signature specimen"
        subtitle="Your signature and initials, kept as images. Draw them or upload a PNG."
      />
      <div className="spec-grid">
        <SpecimenCard kind="signature" title="Signature" image={specimen.signature} width={600} height={180} />
        <SpecimenCard kind="initials" title="Initials" image={specimen.initials} width={300} height={180} />
      </div>
    </>
  );
}
