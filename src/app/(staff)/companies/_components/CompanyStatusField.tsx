"use client";

import { useState } from "react";
import { SelectInput } from "@/components/ui";
import { COMPANY_STATUS_OPTIONS } from "../_lib/company-options";
import { isTerminalCompanyStatus } from "@/server/companies/terminal-company-status";

// The status select with a confirm line: choosing struck off, dissolved, amalgamated or converted stops the company's work on save.
export function CompanyStatusField({ defaultValue }: { defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue ?? "LIVE");
  const stops = isTerminalCompanyStatus(value) && !isTerminalCompanyStatus(defaultValue);
  const resumes = !isTerminalCompanyStatus(value) && isTerminalCompanyStatus(defaultValue);
  return (
    <>
      <SelectInput name="status" options={COMPANY_STATUS_OPTIONS} value={value} onChange={(event) => setValue(event.target.value)} />
      {stops ? (
        <p role="status" className="hint">
          Saving this status cancels open document requests and pauses active services for this company, so billing, deadlines and reminder emails stop.
        </p>
      ) : null}
      {resumes ? (
        <p role="status" className="hint">Saving this status resumes the services that were paused when the company ended.</p>
      ) : null}
    </>
  );
}
