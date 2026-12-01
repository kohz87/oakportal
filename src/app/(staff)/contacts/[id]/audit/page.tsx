import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, PageHead } from "@/components/ui";
import { getScopedDb } from "@/lib/db/scoped";
import { requireCtx } from "@/lib/auth/require-ctx";
import { plainAuditSummary } from "@/lib/labels/plain-audit-summary";
import { listAuditForContact } from "@/server/audit-history/list-audit-for-contact";
import { formatAuditWhen } from "../../../companies/[id]/_components/format-audit-when";
import { ContactAuditTable } from "../../_components/ContactAuditTable";
import { loadContactOrNotFound } from "../../_data/load-contact-or-not-found";

export const metadata: Metadata = { title: "Contact audit history · Oakportal" };

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const { contact } = await loadContactOrNotFound(ctx, id);
  const history = await listAuditForContact(ctx, { contactId: id, limit: 100 });
  const shown = history.map((row) => ({
    id: row.id,
    when: formatAuditWhen(row.at),
    atMs: row.at.getTime(),
    action: row.action,
    summary: plainAuditSummary(row.summary),
    actor: row.actorName || "System",
    channel: row.channel,
  }));
  // A contact brought in by an import has no creation entry: say when it was added to Oakportal, so the list starts with how it began.
  // Asked of the database, not read from the newest 100 rows: a long-lived contact's creation entry is far down the list.
  const hasCreated = (await getScopedDb(ctx).auditLog.count({ where: { resource: "contacts", resourceId: id, action: "CONTACT_CREATED" } })) > 0;
  const rows = hasCreated
    ? shown
    : [...shown, { id: "added-" + id, when: formatAuditWhen(contact.createdAt), atMs: contact.createdAt.getTime(), action: "CONTACT_CREATED", summary: "Contact record added to Oakportal, by import or before this history was kept", actor: "System", channel: "SYSTEM" }];
  return (
    <>
      <PageHead
        breadcrumb={
          <>
            <Link href="/contacts">Contacts</Link> / <Link href={"/contacts/" + id}>{contact.fullName}</Link> / Audit history
          </>
        }
        actions={
          <ButtonLink href={"/contacts/" + id + "/audit/export"} icon="docs" prefetch={false}>
            Export CSV
          </ButtonLink>
        }
        title="Audit history"
        subtitle={contact.fullName + " · every change, company link and ID number view, with who did it and how"}
      />
      <section className="card">
        <ContactAuditTable rows={rows} />
      </section>
    </>
  );
}
