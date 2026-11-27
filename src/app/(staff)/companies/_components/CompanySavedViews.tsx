"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button, TextInput } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { buildCompaniesHref } from "../_lib/build-companies-href";
import { MAX_COMPANY_SAVED_VIEWS, type CompanySavedView } from "../_lib/company-saved-view-schema";
import type { CompanyListFilters } from "../_lib/company-types";
import { readCompanySavedViews } from "../_lib/read-company-saved-views";
import { writeCompanySavedViews } from "../_lib/write-company-saved-views";

export interface CompanySavedViewsProps {
  filters: CompanyListFilters;
  storageKey: string;
}

// Named views of the companies list (search, stage and "my companies"), kept per person in this browser. They show as
// chips; the current filters can be saved under a name. They are read after the page loads, so the first paint
// matches the server.
export function CompanySavedViews({ filters, storageKey }: CompanySavedViewsProps) {
  const [views, setViews] = useState<CompanySavedView[]>([]);
  const [name, setName] = useState("");
  useEffect(() => setViews(readCompanySavedViews(storageKey)), [storageKey]);

  function update(next: CompanySavedView[]) {
    setViews(next);
    writeCompanySavedViews(storageKey, next);
  }
  function save(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim().slice(0, 40);
    if (!trimmed) return;
    const entry: CompanySavedView = { name: trimmed, q: filters.q, stage: filters.stage ?? null, mine: filters.mine };
    update([...views.filter((v) => v.name !== trimmed), entry].slice(-MAX_COMPANY_SAVED_VIEWS));
    setName("");
  }
  const filtersOf = (v: CompanySavedView): CompanyListFilters => ({ q: v.q, stage: v.stage ?? undefined, mine: v.mine });
  const isCurrent = (v: CompanySavedView) => v.q === filters.q && (v.stage ?? undefined) === filters.stage && v.mine === filters.mine;
  return (
    <div className="co-views" aria-label="Saved views">
      {views.length > 0 ? (
        <div className="chips" role="group" aria-label="Saved views">
          {views.map((v) => (
            <span key={v.name} className="acts">
              <Link href={buildCompaniesHref(filtersOf(v))} className={cx("chip", isCurrent(v) && "on")} aria-current={isCurrent(v) ? "page" : undefined}>
                {v.name}
              </Link>
              <Button size="sm" variant="ghost" aria-label={"Remove the view " + v.name} title={"Remove the view " + v.name} onClick={() => update(views.filter((x) => x.name !== v.name))}>
                Remove
              </Button>
            </span>
          ))}
        </div>
      ) : (
        <span className="foot-note">Save the current filters as a named view to come back to them quickly.</span>
      )}
      <form className="acts" onSubmit={save}>
        <TextInput name="viewName" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name this view" maxLength={40} aria-label="View name" />
        <Button type="submit" size="sm" disabled={name.trim() === ""}>
          Save view
        </Button>
      </form>
    </div>
  );
}
