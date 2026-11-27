"use client";

import { useRouter } from "next/navigation";
import { type ChangeEvent, useEffect, useRef } from "react";
import { SearchBox } from "@/components/ui";
import type { CompanyListFilters } from "../_lib/company-types";
import { buildCompaniesHref } from "../_lib/build-companies-href";

const DEBOUNCE_MS = 300;

export interface CompanySearchProps {
  filters: CompanyListFilters;
}

// Search box that writes ?q= into the URL, keeping the stage and owner filters.
export function CompanySearch({ filters }: CompanySearchProps) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const q = event.target.value.trim();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      router.replace(buildCompaniesHref({ ...filters, q }), { scroll: false });
    }, DEBOUNCE_MS);
  }

  return (
    <SearchBox
      type="search"
      name="q"
      placeholder="Search name, UEN, officer, address"
      defaultValue={filters.q}
      autoComplete="off"
      onChange={onChange}
    />
  );
}
