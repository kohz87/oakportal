import type { Metadata } from "next";
import { ButtonLink, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { firstParam } from "@/lib/url/first-param";
import { contactTypeSchema } from "@/server/contacts/schemas";
import { listContacts } from "@/server/contacts/list-contacts";
import { ContactSearchForm } from "./_components/ContactSearchForm";
import { ContactTypeChips } from "./_components/ContactTypeChips";
import { ContactsTable, type ContactListRow } from "./_components/ContactsTable";

export const metadata: Metadata = { title: "Contacts · Oakportal" };

const LIST_LIMIT = 100;

export default async function Page(props: { searchParams: Promise<{ q?: string | string[]; type?: string | string[] }> }) {
  const params = await props.searchParams;
  const ctx = await requireCtx();
  const search = (firstParam(params.q) ?? "").trim().slice(0, 100);
  const typeParsed = contactTypeSchema.safeParse(firstParam(params.type));
  const contactType = typeParsed.success ? typeParsed.data : undefined;
  const found = await listContacts(ctx, { search: search || undefined, contactType, limit: LIST_LIMIT });
  const rows: ContactListRow[] = found.map((row) => ({
    id: row.id,
    fullName: row.fullName,
    contactType: row.contactType,
    idNumberMasked: row.idNumberMasked,
    nationality: row.nationality,
    companies: row.companies.map((company) => company.name),
  }));
  const subtitle =
    rows.length === LIST_LIMIT
      ? "Showing the first " + LIST_LIMIT + " contacts. Narrow the search to see more."
      : rows.length + (rows.length === 1 ? " contact" : " contacts");

  return (
    <>
      <PageHead
        breadcrumb="Clients"
        title="Contacts"
        subtitle={subtitle}
        actions={
          <>
            <ButtonLink href="/contacts/duplicates">Review duplicates</ButtonLink>
            <ButtonLink href="/contacts/new" variant="primary" icon="plus">
              Add contact
            </ButtonLink>
          </>
        }
      />
      <section className="card">
        <div className="contact-inline contact-toolbar">
          <ContactSearchForm search={search} contactType={contactType} />
          <ContactTypeChips search={search} contactType={contactType} />
        </div>
        <ContactsTable rows={rows} />
      </section>
    </>
  );
}
