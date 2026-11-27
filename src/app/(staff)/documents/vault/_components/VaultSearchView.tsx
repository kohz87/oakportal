import { Suspense } from "react";
import { ButtonLink, InlineSearch, ListRow } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { findVaultSnippets } from "@/server/vault/find-vault-snippets";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import type { VaultListParams } from "../_lib/read-vault-list-params";

export interface VaultSearchViewProps {
  ctx: Ctx;
  params: VaultListParams;
}

// Search inside: one large search field and the best-matching documents, each with the page and the text that matched.
export async function VaultSearchView({ ctx, params }: VaultSearchViewProps) {
  const list = params.q ? await listVaultDocuments(ctx, { q: params.q, limit: 12 }) : null;
  const snippets = list ? await findVaultSnippets(ctx, list.rows.map((row) => row.id), params.q) : new Map();
  return (
    <>
      <div className="vault-bigsearch">
        <Suspense fallback={null}>
          <InlineSearch placeholder="Search the text inside every document" />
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
        ) : (
          <div className="empty">{params.q ? "No document matches that text" : "Type a word or phrase to search inside your documents"}</div>
        )}
      </section>
    </>
  );
}
