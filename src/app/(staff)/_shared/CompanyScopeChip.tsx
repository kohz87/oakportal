import { clearCompanyScopeHref } from "./clear-company-scope-href";

export interface CompanyScopeChipProps {
  label: string;
  // The same page with no company in its address.
  next: string;
}

// The company the list is limited to, with a cross that clears the top-bar choice and returns to this page.
export function CompanyScopeChip({ label, next }: CompanyScopeChipProps) {
  return (
    <div className="chips" role="group" aria-label="Company">
      <a href={clearCompanyScopeHref(next)} className="chip on filter-chip">
        {label}
        <span aria-hidden="true">×</span>
        <span className="sr-only">Show all companies, not only {label}</span>
      </a>
    </div>
  );
}
