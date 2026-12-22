import { Suspense } from "react";
import { ButtonLink, describeEmpty, EmptyClear, EmptyState, InlineSearch, ListRow } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { readableFileName } from "@/lib/labels/readable-file-name";
import { findVaultSnippets } from "@/server/vault/find-vault-snippets";
import { hasIndexedVaultText } from "@/server/vault/has-indexed-vault-text";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { MIN_PAGE_TEXT_SEARCH } from "@/server/vault/vault-list-where";
import type { VaultListParams } from "../_lib/read-vault-list-params";
import { buildVaultHref } from "../_lib/vault-href";

export interface VaultSearchViewProps {
  ctx: Ctx;
  params: VaultListParams;
}

const RESULT_LIMIT = 12;

// Search inside: one large search field and the best-matching documents, each with the page and the text that matched.
export async function VaultSearchView({ ctx, params }: VaultSearchViewProps) {
  // One character matches nearly every page, so nothing is searched until there are two.
  const tooShort = params.q.length > 0 && params.q.length < MIN_PAGE_TEXT_SEARCH;
  const list = params.q && !tooShort ? await listVaultDocuments(ctx, { q: params.q, limit: RESULT_LIMIT, withCounts: false }) : null;
  // With no text read from any file, an empty result says why, instead of reading as "nothing matches".
  const indexed = list && list.rows.length === 0 ? await hasIndexedVaultText(ctx) : true;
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
        <p className="foot-note">Searches the text that was read from your documents</p>
        {list && list.rows.length > 0 ? (
          <div className="list">
            {list.rows.map((row) => {
              const hit = snippets.get(row.id);
              const where = hit ? " · page " + hit.pageNumber + ': "' + hit.snippet + '"' : "";
              return (
                <ListRow
                  key={row.id}
                  title={readableFileName({ fileName: row.fileName, originalFileName: row.originalFileName, category: row.category, companyName: row.companyName, createdAt: row.createdAt })}
                  subtitle={(row.companyName ?? "No company") + where}
                  right={
                    <ButtonLink href={"/documents/vault/" + row.id + "?q=" + encodeURIComponent(params.q)} size="sm">
                      Open
                    </ButtonLink>
                  }
                />
              );
            })}
            {list.total > list.rows.length ? (
              <p className="foot-note">
                {"Showing " + list.rows.length + " of " + list.total.toLocaleString("en-SG") + " documents that match. Type more of the phrase to narrow it."}
              </p>
            ) : null}
          </div>
        ) : tooShort ? (
          <EmptyState title="Type at least 2 characters" description="One letter would match almost every page. Add another to search inside your documents." />
        ) : !indexed ? (
          <EmptyState
            title="No document has been read yet, so there is no text to search"
            description="Search inside only finds words that were read from a document, and none of your files have been read. To find a file, search by its name in the Processing queue."
            action={<ButtonLink href={buildVaultHref(params, { view: "queue", q: params.q })} size="sm">Search file names</ButtonLink>}
          />
        ) : (
          <EmptyState title={empty.title} description={empty.hint || undefined} action={<EmptyClear empty={empty} href={buildVaultHref(params, { q: "" })} />} />
        )}
      </section>
    </>
  );
}
