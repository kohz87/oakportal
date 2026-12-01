import { Suspense } from "react";
import { ButtonLink, describeEmpty, EmptyClear, EmptyState, InlineSearch, ListRow } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { findVaultSnippets } from "@/server/vault/find-vault-snippets";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { MIN_PAGE_TEXT_SEARCH } from "@/server/vault/vault-list-where";
import type { VaultListParams } from "../_lib/read-vault-list-params";
import { buildVaultHref } from "../_lib/vault-href";

export interface VaultSearchViewProps {
  ctx: Ctx;
  params: VaultListParams;
}

// Search inside: one large search field and the best-matching documents, each with the page and the text that matched.
export async function VaultSearchView({ ctx, params }: VaultSearchViewProps) {
  // One character matches nearly every page, so nothing is searched until there are two.
  const tooShort = params.q.length > 0 && params.q.length < MIN_PAGE_TEXT_SEARCH;
  const list = params.q && !tooShort ? await listVaultDocuments(ctx, { q: params.q, limit: 12, withCounts: false }) : null;
  const snippets = list ? await findVaultSnippets(ctx, list.rows.map((row) => row.id), params.q) : new Map();
  const empty = describeEmpty({
    noun: "documents",
    search: params.q,
    firstRun: { title: "Type a word or phrase to search inside your documents", hint: "" },
  });
  return (
    <>
      <div className="vault-bigsearch">
        <Suspense fallback={null}>
          <InlineSearch maxLength={200} placeholder="Search the text inside every document" />
        </Suspense>
      </div>
      <section className="card">
        <h2>Best match</h2>
        <p className="foot-note">Searches the text inside every document you can see</p>
        {list && list.rows.length > 0 ? (
          <div className="list">
            {list.rows.map((row) => {
              const hit = snippets.get(row.id);
              const where = hit ? " · page " + hit.pageNumber + ': "' + hit.snippet + '"' : "";
              return (
                <ListRow
                  key={row.id}
                  title={row.fileName}
                  subtitle={(row.companyName ?? "No company") + where}
                  right={
                    <ButtonLink href={"/documents/vault/" + row.id + "?q=" + encodeURIComponent(params.q)} size="sm">
                      Open
                    </ButtonLink>
                  }
                />
              );
            })}
          </div>
        ) : tooShort ? (
          <EmptyState title="Type at least 2 characters" description="One letter would match almost every page. Add another to search inside your documents." />
        ) : (
          <EmptyState title={empty.title} description={empty.hint || undefined} action={<EmptyClear empty={empty} href={buildVaultHref(params, { q: "" })} />} />
        )}
      </section>
    </>
  );
}
