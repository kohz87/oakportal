"use client";

import { useRouter } from "next/navigation";

export interface FormStatusTabsProps {
  active: string;
  counts: { all: number; draft: number; published: number; archived: number };
}

// The All / Draft / Published / Archived switch above the forms list. It moves to the filtered URL.
export function FormStatusTabs({ active, counts }: FormStatusTabsProps) {
  const router = useRouter();
  const items: [string, string, number][] = [
    ["all", "All", counts.all],
    ["draft", "Draft", counts.draft],
    ["published", "Published", counts.published],
    ["archived", "Archived", counts.archived],
  ];
  return (
    <div className="tools">
      <div className="seg" role="tablist">
        {items.map(([value, label, count]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={active === value}
            className={active === value ? "on" : undefined}
            onClick={() => router.push(value === "all" ? "/documents/forms" : "/documents/forms?status=" + value)}
          >
            {label}
            <span className="n">{count}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
