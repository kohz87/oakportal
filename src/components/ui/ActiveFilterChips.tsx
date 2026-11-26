import Link from "next/link";

export interface ActiveFilterItem {
  key: string;
  label: string;
  // The same page with this filter removed.
  href: string;
}

export interface ActiveFilterChipsProps {
  items: ActiveFilterItem[];
}

// One removable chip per active filter. Each chip is a link that drops that filter from the URL.
export function ActiveFilterChips({ items }: ActiveFilterChipsProps) {
  if (items.length === 0) return null;
  return (
    <div className="chips" role="group" aria-label="Active filters">
      {items.map((item) => (
        <Link key={item.key} href={item.href} scroll={false} className="chip on filter-chip">
          {item.label}
          <span aria-hidden="true">×</span>
          <span className="sr-only">Remove filter: {item.label}</span>
        </Link>
      ))}
    </div>
  );
}
