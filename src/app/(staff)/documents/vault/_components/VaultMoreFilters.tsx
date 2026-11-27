"use client";

import { Suspense } from "react";
import { MoreMenu, type SelectOption } from "@/components/ui";
import type { VaultListParams } from "../_lib/read-vault-list-params";
import { VaultFilterFields } from "./VaultFilterFields";

export interface VaultMoreFiltersProps {
  params: VaultListParams;
  companies: SelectOption[];
  categories: SelectOption[];
}

// The "…" menu next to Columns: the category and company filters (the mockup's toolbar has only search and Columns).
export function VaultMoreFilters({ params, companies, categories }: VaultMoreFiltersProps) {
  return (
    <MoreMenu label="More filters">
      {() => (
        <Suspense fallback={null}>
          <VaultFilterFields params={params} companies={companies} categories={categories} />
        </Suspense>
      )}
    </MoreMenu>
  );
}
