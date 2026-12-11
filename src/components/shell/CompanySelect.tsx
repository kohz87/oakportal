"use client";

import { useRouter } from "next/navigation";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { companyScopeCookie } from "./company-scope-cookie";
import { sortCompanyOptions } from "./sort-company-options";
import { ALL_COMPANIES } from "./shell-keys";
import type { CompanyOption } from "./types";

export interface CompanySelectProps {
  companies: readonly CompanyOption[];
  value: string;
}

/** Shows one company's records, or all of them. Type to search every company; arrow keys move, Enter or a click picks, Escape puts the current choice back. Only a pick changes anything: emptying the box to search does not. The choice is kept in a cookie and the Companies, Tasks, Deadlines, Billing, E-signing, Services, Contacts and Generated documents lists show only that company. Names are shown in full, as the search results show them. */
export function CompanySelect({ companies, value }: CompanySelectProps) {
  const router = useRouter();

  function handleChange(next: string) {
    document.cookie = companyScopeCookie(next);
    router.refresh();
  }

  return (
    <CompanyPicker
      name="company"
      className="cosel-pick"
      aria-label="Show one company"
      emptyLabel="All companies"
      placeholder="Type to search all companies"
      clearOnEmpty={false}
      options={sortCompanyOptions(companies).map((company) => ({ value: company.id, label: company.name }))}
      value={value === ALL_COMPANIES ? "" : value}
      onChange={handleChange}
    />
  );
}
