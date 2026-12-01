"use client";

import { Suspense } from "react";
import { FilterPopover, type SelectOption } from "@/components/ui";
import type { VaultListParams } from "../_lib/read-vault-list-params";
import { VaultFilterFields } from "./VaultFilterFields";

export interface VaultMoreFiltersProps {
  params: VaultListParams;
  companies: SelectOption[];
  categories: SelectOption[];
}

// The labelled Filters button next to Columns, with how many filters are on: the category and company filters.
export function VaultMoreFilters({ params, companies, categories }: VaultMoreFiltersProps) {
  return (
    <FilterPopover activeCount={[params.category, params.companyId].filter(Boolean).length} align="right">
      <Suspense fallback={null}>
        <VaultFilterFields params={params} companies={companies} categories={categories} />
      </Suspense>
    </FilterPopover>
  );
}
