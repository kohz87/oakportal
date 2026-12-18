import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { Paged } from "@/lib/paging/slice-page";
import { PICKER_PAGE_SIZE } from "@/lib/paging/picker-page-size";
import { countListedGeneratedDocuments } from "@/server/generation/count-listed-generated-documents";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import type { PickerDocument } from "../_lib/picker-types";
import { toGeneratedPickerDocuments } from "./to-generated-picker-documents";
import { toVaultPickerDocument } from "./to-vault-picker-document";

const pageSchema = z.object({
  source: z.enum(["VAULT", "GENERATED"]),
  companyId: z.string().trim().max(64).nullable(),
  query: z.string().trim().max(120),
  page: z.number().int().min(1).max(100000),
});

// One page of the vault or the generated documents for the step 1 picker, searched on the server. A page past the last one answers the last page.
// The list services check the person's permission for their own list.
export async function loadPickerDocumentsPage(ctx: Ctx, input: unknown): Promise<Paged<PickerDocument>> {
  const { source, companyId, query, page } = parseOrThrow(pageSchema, input);
  const pageSize = PICKER_PAGE_SIZE;
  if (source === "VAULT") {
    const first = await listVaultDocuments(ctx, { companyId: companyId ?? undefined, q: query || undefined, page, limit: pageSize, withCounts: false });
    const last = Math.max(1, Math.ceil(first.total / pageSize));
    const at = first.rows.length === 0 && page > last ? last : page;
    const listing = at === page ? first : await listVaultDocuments(ctx, { companyId: companyId ?? undefined, q: query || undefined, page: at, limit: pageSize, withCounts: false });
    return { rows: listing.rows.map(toVaultPickerDocument), total: listing.total, page: at, pageSize };
  }
  const total = await countListedGeneratedDocuments(ctx, { companyId: companyId ?? undefined, q: query });
  const at = Math.min(page, Math.max(1, Math.ceil(total / pageSize)));
  const rows = await listGeneratedDocuments(ctx, { companyId: companyId ?? undefined, q: query, page: at, limit: pageSize });
  return { rows: await toGeneratedPickerDocuments(ctx, rows), total, page: at, pageSize };
}
