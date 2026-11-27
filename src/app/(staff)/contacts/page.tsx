import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { Metadata } from "next";
import { ButtonLink, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { firstParam } from "@/lib/url/first-param";
import { contactTypeSchema } from "@/server/contacts/schemas";
import { countContacts } from "@/server/contacts/count-contacts";
import { listDuplicatePairs } from "@/server/contacts/list-duplicate-pairs";
import { listContacts } from "@/server/contacts/list-contacts";
import { loadIfPermitted } from "../companies/_lib/load-if-permitted";
import { DuplicatePairRow } from "./duplicates/_components/DuplicatePairRow";
import { duplicatePairsPreview } from "./_components/duplicate-pairs-preview";
import { ContactSearch } from "./_components/ContactSearch";
import { ContactTypeChips } from "./_components/ContactTypeChips";
import { ReviewDuplicatesButton } from "./_components/ReviewDuplicatesButton";
import { ContactsTable, type ContactListRow } from "./_components/ContactsTable";

export const metadata: Metadata = { title: "Contacts · Oakportal" };

const LIST_LIMIT = 100;

export default async function Page(props: { searchParams: Promise<{ q?: string | string[]; type?: string | string[] }> }) {
  const params = await props.searchParams;
  const ctx = await requireCtx();
  const search = (firstParam(params.q) ?? "").trim().slice(0, 100);
  const typeParsed = contactTypeSchema.safeParse(firstParam(params.type));
  const contactType = typeParsed.success ? typeParsed.data : undefined;
  const [found, total, duplicates] = await Promise.all([
    listContacts(ctx, { search: search || undefined, contactType, limit: LIST_LIMIT }, { matchIdNumber: true }),
    countContacts(ctx),
    loadIfPermitted(() => listDuplicatePairs(ctx)),
  ]);
  const rows: ContactListRow[] = found.map((row) => ({
    id: row.id,
    fullName: row.fullName,
    contactType: row.contactType,
    idNumber: row.idNumberMasked ? (row.identificationType ? humanizeEnum(row.identificationType) + " " : "") + row.idNumberMasked : null,
    nationality: row.nationality,
    email: row.email,
    phone: row.phone,
    companies: row.companies.map((company) => shortCompanyName(company.name)),
  }));
  const subtitle = total + " individual and corporate contacts";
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
                <DuplicatePairRow key={pair.leftContactId + "|" + pair.rightContactId} pair={pair} />
              ))}
            </ReviewDuplicatesButton>
            <ButtonLink href="/contacts/new" variant="primary" icon="plus">
              Add contact
            </ButtonLink>
          </>
        }
      />
      <section className="card">
        <ContactsTable
          rows={rows}
          search={<ContactSearch search={search} contactType={contactType} />}
          typeFilter={<ContactTypeChips search={search} contactType={contactType} />}
          typeActive={Boolean(contactType)}
        />
        {rows.length === LIST_LIMIT ? (
          <p className="foot-note">Showing the first {LIST_LIMIT} contacts. Narrow the search to see more.</p>
        ) : null}
      </section>
    </>
  );
}
