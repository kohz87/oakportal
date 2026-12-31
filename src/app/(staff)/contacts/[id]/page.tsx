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
import { CommunicationLogCard } from "../../communication/_components/CommunicationLogCard";
import { ContactScreeningCard } from "../_components/ContactScreeningCard";
import { DuplicatesCard } from "../_components/DuplicatesCard";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { listContactScreenings } from "@/server/contacts/screening/list-contact-screenings";
import { getContactCheckState } from "@/server/screening/get-contact-check-state";
import { loadScreeningControls } from "@/server/screening/load-screening-controls";
import { titleMetadata } from "../../_shared/title-metadata";
import { loadCompanyOptions } from "../_data/load-company-options";
import { loadContactOrNotFound } from "../_data/load-contact-or-not-found";

export const generateMetadata = titleMetadata("contact");

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const { contact, details, detailCompanies, companies } = await loadContactOrNotFound(ctx, id);
  const [candidates, companyOptions, canMerge, canEdit, roles, kycForms, screenings, controls] = await Promise.all([
    findDuplicateContacts(ctx, { contactId: id }),
    loadCompanyOptions(ctx),
    hasPermission(ctx, "contacts", "delete"),
    hasPermission(ctx, "contacts", "update"),
    loadIfPermitted(() => listContactRoles(ctx, id)),
    loadIfPermitted(() => listContactFormLinks(ctx, id)),
    listContactScreenings(ctx, { contactId: id }),
    loadScreeningControls(ctx, { contactId: id }),
  ]);
  const checkState = await getContactCheckState(ctx, id, screenings.map(({ createdAt }) => createdAt).sort().at(-1) ?? null);
  // The companies this contact is linked to, once each (a person with two roles at a company is one company).
  const linkedCompanies = [...new Map(companies.map((link) => [link.companyId, { value: link.companyId, label: link.name }])).values()];
  // Add detail offers the linked companies first, then the others; no list without companies read.
  const detailOptions = companyOptions && [...new Map([...linkedCompanies, ...companyOptions].map((option) => [option.value, option])).values()];
  const typeLabel = contact.contactType === "CORPORATE" ? "Corporate" : "Individual";
  return (
    <>
      <PageHead
        back="/contacts"
        breadcrumb={<Link href="/contacts">Contacts</Link>}
        title={contact.fullName}
        subtitle={typeLabel + (contact.nationality ? " · " + contact.nationality : "")}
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
          canEdit={canEdit}
          corporate={contact.contactType === "CORPORATE"}
          idNumberMasked={contact.idNumberMasked}
          identificationType={contact.identificationType}
          nationality={contact.nationality}
          details={details}
          detailCompanies={detailCompanies}
          companyOptions={detailOptions}
        />
        <CompanyLinksCard contactId={id} links={companies} companyOptions={companyOptions} roles={roles ?? undefined} />
        <CommunicationLogCard
          ctx={ctx}
          companyIds={linkedCompanies.map((company) => company.value)}
          logCompanies={linkedCompanies}
          subtitle="Logged against the companies this contact is linked to"
        />
        <ContactScreeningCard contactId={id} name={contact.fullName} results={screenings} state={checkState} controls={controls} today={singaporeDayKey(new Date())} />
        {kycForms ? <ContactKycCard forms={kycForms} /> : null}
        {candidates.length > 0 ? <DuplicatesCard contactId={id} fullName={contact.fullName} candidates={candidates} canMerge={canMerge} /> : null}
      </StatRow>
    </>
  );
}
