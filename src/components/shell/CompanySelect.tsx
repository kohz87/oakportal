"use client";

import { useRouter } from "next/navigation";
import type { ChangeEvent } from "react";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { ALL_COMPANIES, COMPANY_COOKIE, SEARCH_COMPANIES } from "./shell-keys";
import type { CompanyOption } from "./types";

export interface CompanySelectProps {
  companies: readonly CompanyOption[];
  value: string;
}

/** Shows one company's records, or all of them. The choice is kept in a cookie and the Tasks, Deadlines and Billing lists show only that company. The last choice clears the choice and opens the Companies search. */
export function CompanySelect({ companies, value }: CompanySelectProps) {
  const router = useRouter();

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value;
    if (next === SEARCH_COMPANIES) {
      // Back to all companies first (the clear route drops the cookie), then the Companies search.
      window.location.assign("/company-scope/clear?next=" + encodeURIComponent("/companies"));
      return;
    }
    document.cookie = COMPANY_COOKIE + "=" + encodeURIComponent(next) + "; path=/; max-age=31536000; samesite=lax";
    router.refresh();
  }

  return (
    <select className="cosel" aria-label="Show one company" value={value} onChange={handleChange}>
      <option value={ALL_COMPANIES}>All companies</option>
      {companies.map((company) => (
        <option key={company.id} value={company.id} title={company.name}>
          {shortCompanyName(company.name)}
        </option>
      ))}
      <option value={SEARCH_COMPANIES}>Search all companies...</option>
    </select>
  );
}
