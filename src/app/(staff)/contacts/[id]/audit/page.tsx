import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, PageHead, Pager, withSort } from "@/components/ui";
import { getScopedDb } from "@/lib/db/scoped";
import { requireCtx } from "@/lib/auth/require-ctx";
import { plainAuditSummary } from "@/lib/labels/plain-audit-summary";
import { clampPage } from "@/lib/sort/clamp-page";
import { readSort } from "@/lib/sort/read-sort";
import { readPage } from "@/lib/url/read-page";
import { countAuditForContact } from "@/server/audit-history/count-audit-for-contact";
import { listAuditForContact } from "@/server/audit-history/list-audit-for-contact";
import { formatAuditWhen } from "../../../companies/[id]/_components/format-audit-when";
import { ContactAuditTable } from "../../_components/ContactAuditTable";
import { showsAddedRow } from "../../_lib/shows-added-row";
import { loadContactOrNotFound } from "../../_data/load-contact-or-not-found";

export const metadata: Metadata = { title: "Contact audit history · Oakportal" };

const PAGE_SIZE = 50;
const SORT_KEYS = ["when", "action", "summary", "actor", "channel"];

// A contact's history, 50 rows a page, ordered in the database (all pages) by the column picked in the header.
export default async function Page(props: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await props.params;
  const query = await props.searchParams;
  const ctx = await requireCtx();
  const { contact } = await loadContactOrNotFound(ctx, id);
  const sort = readSort(query, SORT_KEYS);
  // A contact brought in by an import has no creation entry: say when it was added to Oakportal, so the list starts with how it began.
  // Asked of the database, not read from a page of rows: a long-lived contact's creation entry is far down the list.
  const [stored, created] = await Promise.all([
    countAuditForContact(ctx, { contactId: id }),
    getScopedDb(ctx).auditLog.count({ where: { resource: "contacts", resourceId: id, action: "CONTACT_CREATED" } }),
  ]);
  const hasCreated = created > 0;
  // The added line is one more row of the list (the last one, or the first when sorted oldest first), so the pager counts it.
  const total = stored + (hasCreated ? 0 : 1);
  const page = clampPage(readPage(query.page), total, PAGE_SIZE);
  const read = (at: number, limit: number) => listAuditForContact(ctx, { contactId: id, limit, page: at, sort });
  // Oldest first, the added line is the first row of the list, so it pushes every stored row down by one: each page starts with the
  // line (page 1) or the last stored row of the page before, and leaves its own last stored row to the next page.
  const addedFirst = !hasCreated && sort?.key === "when" && sort.dir === "asc";
  const [history, carried] = await Promise.all([read(page, PAGE_SIZE), addedFirst && page > 1 ? read((page - 1) * PAGE_SIZE, 1) : []]);
  const toRow = (row: (typeof history)[number]) => ({
    id: row.id,
    when: formatAuditWhen(row.at),
    atMs: row.at.getTime(),
    action: row.action,
    summary: plainAuditSummary(row.summary),
    actor: row.actorName || "System",
    channel: row.channel,
  });
  const added = { id: "added-" + id, when: formatAuditWhen(contact.createdAt), atMs: contact.createdAt.getTime(), action: "CONTACT_CREATED", summary: "Contact record added to Oakportal, by import or before this history was kept", actor: "System", channel: "SYSTEM" };
  const shown = history.map(toRow);
  const rows = addedFirst
    ? [...(page === 1 ? [added] : carried.map(toRow)), ...shown.slice(0, PAGE_SIZE - 1)]
    : !hasCreated && showsAddedRow(page, PAGE_SIZE, stored)
      ? [...shown, added]
      : shown;
  return (
    <>
      <PageHead
        back={"/contacts/" + id}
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
        <ContactAuditTable rows={rows} sort={{ current: sort, baseHref: "/contacts/" + id + "/audit", presorted: true }} />
        <Pager page={page} pageSize={PAGE_SIZE} total={total} baseHref={withSort("/contacts/" + id + "/audit", sort)} noun={["history entry", "history entries"]} label="History pages" />
      </section>
    </>
  );
}
