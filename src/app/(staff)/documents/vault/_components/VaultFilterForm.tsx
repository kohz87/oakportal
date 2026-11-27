import { Suspense } from "react";
import {
  ActiveFilterChips,
  Button,
  FilterPopover,
  InlineSearch,
  type ActiveFilterItem,
  type SelectOption,
} from "@/components/ui";
import { optionLabel } from "../../../_shared/option-label";
import { buildVaultHref } from "../_lib/vault-href";
import type { VaultListParams } from "../_lib/read-vault-list-params";
import { VaultFilterFields } from "./VaultFilterFields";

export interface VaultFilterFormProps {
  params: VaultListParams;
  companies: SelectOption[];
  categories: SelectOption[];
}

// The left side of the vault table toolbar: inline search, the Filters pill with its popover, and one removable chip per active filter.
// Without JavaScript the noscript form does the same with a plain GET.
export function VaultFilterForm({ params, companies, categories }: VaultFilterFormProps) {
  const placeholder = params.view === "search" ? "Search inside documents" : "Search file name, vendor, document number";
  const items: ActiveFilterItem[] = [];
  if (params.q) items.push({ key: "q", label: "Search: " + params.q, href: buildVaultHref(params, { q: "" }) });
  if (params.category) {
    items.push({ key: "category", label: "Category: " + optionLabel(categories, params.category), href: buildVaultHref(params, { category: "" }) });
  }
  if (params.companyId) {
    items.push({ key: "company", label: optionLabel(companies, params.companyId), href: buildVaultHref(params, { companyId: "" }) });
  }
  const activeCount = [params.category, params.companyId].filter(Boolean).length;
  return (
    <div className="tools-l fill vault-toolbar">
        <Suspense fallback={null}>
          <InlineSearch placeholder={placeholder} />
        </Suspense>
        <Suspense fallback={null}>
          <FilterPopover activeCount={activeCount}>
            <VaultFilterFields params={params} companies={companies} categories={categories} />
          </FilterPopover>
        </Suspense>
        <ActiveFilterChips items={items} />
        <noscript>
          <form method="get" action="/documents/vault" role="search" className="work-filter" aria-label="Filter documents">
            {params.view !== "queue" ? <input type="hidden" name="view" value={params.view} /> : null}
            {params.status !== "all" ? <input type="hidden" name="status" value={params.status} /> : null}
            <input type="search" name="q" className="input" defaultValue={params.q} aria-label={placeholder} />
            <VaultFilterFields params={params} companies={companies} categories={categories} />
            <Button type="submit">Apply filters</Button>
          </form>
        </noscript>
    </div>
  );
}
