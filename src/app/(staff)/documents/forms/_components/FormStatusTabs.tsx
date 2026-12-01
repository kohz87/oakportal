"use client";

import { useRouter, useSearchParams } from "next/navigation";

export interface FormStatusTabsProps {
  active: string;
  counts: { all: number; draft: number; published: number; archived: number };
}

// The All / Draft / Published / Archived switch above the forms list. It moves to the filtered URL and keeps the search.
export function FormStatusTabs({ active, counts }: FormStatusTabsProps) {
  const router = useRouter();
  const search = useSearchParams().get("q");
  const items: [string, string, number][] = [
    ["all", "All", counts.all],
    ["draft", "Draft", counts.draft],
    ["published", "Published", counts.published],
    ["archived", "Archived", counts.archived],
  ];
  const hrefFor = (value: string) => {
    const query = new URLSearchParams();
    if (value !== "all") query.set("status", value);
    if (search) query.set("q", search);
    const text = query.toString();
    return "/documents/forms" + (text ? "?" + text : "");
  };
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
            onClick={() => router.push(hrefFor(value))}
          >
            {label}
            <span className="n">{count}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
