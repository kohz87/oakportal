import Link from "next/link";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "on", label: "On" },
  { value: "attention", label: "Needs attention" },
  { value: "archived", label: "Archived" },
] as const;

export interface AutomationFilterChipsProps {
  current: string;
}

// The list's filters, as links so each one can be shared and reloaded (?show=...).
export function AutomationFilterChips({ current }: AutomationFilterChipsProps) {
  return (
    <div className="chips" role="group" aria-label="Show automations">
      {FILTERS.map((filter) => (
        <Link key={filter.value} href={filter.value === "all" ? "/automations" : "/automations?show=" + filter.value} className={filter.value === current ? "chip on" : "chip"}>
          {filter.label}
        </Link>
      ))}
    </div>
  );
}
