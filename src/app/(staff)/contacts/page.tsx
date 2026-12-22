import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, InlineSearch, PageHead, Pager, withSort } from "@/components/ui";
import { formatPhone } from "@/lib/contacts/format-phone";
import { readSort } from "@/lib/sort/read-sort";
import { CONTACT_SORT_KEYS } from "@/server/contacts/contact-sort-keys";
import { requireCtx } from "@/lib/auth/require-ctx";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { clampPage } from "@/lib/sort/clamp-page";
import { readPage } from "@/lib/url/read-page";
import { firstParam } from "@/lib/url/first-param";
import { contactTypeSchema } from "@/server/contacts/schemas";
import { countContacts } from "@/server/contacts/count-contacts";
import { listDuplicatePairs } from "@/server/contacts/list-duplicate-pairs";
import { countListedContacts } from "@/server/contacts/count-listed-contacts";
import { listContacts } from "@/server/contacts/list-contacts";
import { CompanyScopeChip } from "../_shared/CompanyScopeChip";
import { clearCompanyScopeHref } from "../_shared/clear-company-scope-href";
import { loadCompanyChoices } from "../_shared/load-company-choices";
import { optionLabel } from "../_shared/option-label";
import { readCompanyScope } from "../_shared/read-company-scope";
import { loadIfPermitted } from "../companies/_lib/load-if-permitted";
import { hasPermission } from "@/lib/permissions/has-permission";
import { DuplicatePairRow } from "./duplicates/_components/DuplicatePairRow";
import { duplicatePairsPreview } from "./_components/duplicate-pairs-preview";
import { contactFilterLabels } from "./_components/contact-filter-labels";
import { contactSubtitle } from "./_components/contact-subtitle";
import { ContactTypeChips } from "./_components/ContactTypeChips";
import { ReviewDuplicatesButton } from "./_components/ReviewDuplicatesButton";
import { ContactsTable, type ContactListRow } from "./_components/ContactsTable";

export const metadata: Metadata = { title: "Contacts · Oakportal" };

const LIST_LIMIT = 50;

export default async function Page(props: { searchParams: Promise<{ q?: string | string[]; type?: string | string[]; page?: string | string[]; sort?: string | string[]; dir?: string | string[] }> }) {
  const params = await props.searchParams;
  const ctx = await requireCtx();
  const search = (firstParam(params.q) ?? "").trim().slice(0, 100);
  const typeParsed = contactTypeSchema.safeParse(firstParam(params.type));
  const contactType = typeParsed.success ? typeParsed.data : undefined;
  const asked = readPage(params.page);
  const sort = readSort(params, CONTACT_SORT_KEYS);
  const companyId = await readCompanyScope(ctx);
  const filter = { search: search || undefined, contactType, companyId };
  const [askedFor, matching, total, duplicates, companyChoices, canMerge] = await Promise.all([
    listContacts(ctx, { ...filter, limit: LIST_LIMIT, page: asked, sort }, { matchIdNumber: true }),
    countListedContacts(ctx, filter, { matchIdNumber: true }),
    countContacts(ctx),
    loadIfPermitted(() => listDuplicatePairs(ctx)),
    companyId ? loadCompanyChoices(ctx, [companyId]) : null,
    hasPermission(ctx, "contacts", "delete"),
  ]);
  // A page past the end (an old address, or contacts that have gone since) reads the last page instead.
  const page = clampPage(asked, matching, LIST_LIMIT);
  const found = page === asked ? askedFor : await listContacts(ctx, { ...filter, limit: LIST_LIMIT, page, sort }, { matchIdNumber: true });
  const companyLabel = companyId ? optionLabel(companyChoices, companyId) : null;
  const rows: ContactListRow[] = found.map((row) => ({
    id: row.id,
    fullName: row.fullName,
    contactType: row.contactType,
    idNumber: row.idNumberMasked ? (row.identificationType ? humanizeEnum(row.identificationType) + " " : "") + row.idNumberMasked : null,
    nationality: row.nationality,
    email: row.email,
    phone: row.phone ? formatPhone(row.phone) : null,
    companies: row.companies.map((company) => shortCompanyName(company.name)),
    emailCompany: row.emailCompany,
    phoneCompany: row.phoneCompany,
  }));
  const query = new URLSearchParams();
  if (search) query.set("q", search);
  if (contactType) query.set("type", contactType);
  const contactsHref = query.size ? "/contacts?" + query.toString() : "/contacts";
  const subtitle = contactSubtitle(total, matching, Boolean(search || contactType || companyId));
  const dupCount = duplicates?.length ?? 0;
  const preview = duplicatePairsPreview(duplicates ?? []);

  return (
    <>
      <PageHead
        title="Contacts"
        subtitle={subtitle}
        actions={
          <>
            <ReviewDuplicatesButton count={dupCount} more={preview.more}>
              {preview.shown.map((pair) => (
                <DuplicatePairRow key={pair.leftContactId + "|" + pair.rightContactId} pair={pair} canMerge={canMerge} />
              ))}
            </ReviewDuplicatesButton>
            <ButtonLink href="/contacts/new" variant="primary" icon="plus">
              Add contact
            </ButtonLink>
          </>
        }
      />
      {companyId && companyLabel ? <CompanyScopeChip label={companyLabel} next={withSort(contactsHref, sort)} /> : null}
      <section className="card">
        <ContactsTable
          rows={rows}
          search={
            <Suspense fallback={null}>
              <InlineSearch maxLength={100} placeholder="Search name, email, phone or ID number" />
            </Suspense>
          }
          typeFilter={<ContactTypeChips search={search} contactType={contactType} />}
          sort={{ current: sort, baseHref: contactsHref, presorted: true }}
          searchText={search}
          filterLabels={[...(companyLabel ? [companyLabel] : []), ...contactFilterLabels(contactType)]}
          clearHref={companyId ? clearCompanyScopeHref("/contacts") : "/contacts"}
        />
        <Pager page={page} pageSize={LIST_LIMIT} total={matching} baseHref={withSort(contactsHref, sort)} noun={["contact", "contacts"]} />
      </section>
    </>
  );
}
