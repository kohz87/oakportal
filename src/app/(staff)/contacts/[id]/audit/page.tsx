import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, PageHead } from "@/components/ui";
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
  const rows = history.map((row) => ({
    id: row.id,
    when: formatAuditWhen(row.at),
    action: row.action,
    summary: plainAuditSummary(row.summary),
    actor: row.actorName || "System",
    channel: row.channel,
  }));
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
        subtitle={contact.fullName + " · ID number views are also logged here"}
      />
      <section className="card">
        <ContactAuditTable rows={rows} />
      </section>
    </>
  );
}
