import Link from "next/link";
import { ButtonLink, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { StatRow } from "@/components/ui";
import { listContactFormLinks } from "@/server/contacts/list-contact-form-links";
import { listContactRoles } from "@/server/contacts/list-contact-roles";
import { loadIfPermitted } from "../../companies/_lib/load-if-permitted";
import { findDuplicateContacts } from "@/server/contacts/find-duplicate-contacts";
import { ContactKycCard } from "../_components/ContactKycCard";
import { CompanyLinksCard } from "../_components/CompanyLinksCard";
import { ContactDetailsCard } from "../_components/ContactDetailsCard";
import { DuplicatesCard } from "../_components/DuplicatesCard";
import { titleMetadata } from "../../_shared/title-metadata";
import { loadCompanyOptions } from "../_data/load-company-options";
import { loadContactOrNotFound } from "../_data/load-contact-or-not-found";

export const generateMetadata = titleMetadata("contact");

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const { contact, details, companies } = await loadContactOrNotFound(ctx, id);
  const [candidates, companyOptions, canMerge, roles, kycForms] = await Promise.all([
    findDuplicateContacts(ctx, { contactId: id }),
    loadCompanyOptions(ctx),
    hasPermission(ctx, "contacts", "delete"),
    loadIfPermitted(() => listContactRoles(ctx, id)),
    loadIfPermitted(() => listContactFormLinks(ctx, id)),
  ]);
  const typeLabel = contact.contactType === "CORPORATE" ? "Corporate" : "Individual";
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/contacts">Contacts</Link>}
        title={contact.fullName}
        subtitle={typeLabel + " · " + (contact.nationality ?? "No nationality recorded")}
        actions={
          <>
            <ButtonLink href={"/contacts/" + id + "/audit"} icon="eye">
              Audit history
            </ButtonLink>
            <ButtonLink href={"/contacts/" + id + "/edit"} icon="pen">
              Edit
            </ButtonLink>
          </>
        }
      />
      <StatRow min={340}>
        <ContactDetailsCard
          contactId={id}
          idNumberMasked={contact.idNumberMasked}
          identificationType={contact.identificationType}
          nationality={contact.nationality}
          details={details}
        />
        <CompanyLinksCard contactId={id} links={companies} companyOptions={companyOptions} roles={roles ?? undefined} />
        {kycForms ? <ContactKycCard forms={kycForms} /> : null}
        {candidates.length > 0 ? <DuplicatesCard contactId={id} fullName={contact.fullName} candidates={candidates} canMerge={canMerge} /> : null}
      </StatRow>
    </>
  );
}
