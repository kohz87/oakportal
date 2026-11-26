"use client";

import { useRouter } from "next/navigation";
import type { ChangeEvent } from "react";
import { ALL_COMPANIES, COMPANY_COOKIE } from "./shell-keys";
import type { CompanyOption } from "./types";

export interface CompanySelectProps {
  companies: readonly CompanyOption[];
  value: string;
}

/** Shows one company's records, or all of them. The choice is kept in a cookie. */
export function CompanySelect({ companies, value }: CompanySelectProps) {
  const router = useRouter();

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value;
    document.cookie = COMPANY_COOKIE + "=" + encodeURIComponent(next) + "; path=/; max-age=31536000; samesite=lax";
    router.refresh();
  }

  return (
    <select className="cosel" aria-label="Show one company" value={value} onChange={handleChange}>
      <option value={ALL_COMPANIES}>All companies</option>
      {companies.map((company) => (
        <option key={company.id} value={company.id}>
          {company.name}
        </option>
      ))}
    </select>
  );
}
