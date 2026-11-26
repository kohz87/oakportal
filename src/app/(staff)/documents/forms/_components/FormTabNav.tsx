"use client";

import { useRouter } from "next/navigation";

export interface FormTabNavItem {
  value: string;
  label: string;
  href: string;
}

// The tab row on a form page. Tabs are buttons (as in the mockup) that move to their URL, so the open tab survives a reload.
export function FormTabNav({ items, active }: { items: readonly FormTabNavItem[]; active: string }) {
  const router = useRouter();
  return (
    <div className="tabs" role="tablist">
      {items.map((item) => (
        <button key={item.value} type="button" role="tab" aria-selected={active === item.value} className={active === item.value ? "on" : undefined} onClick={() => router.push(item.href)}>
          {item.label}
        </button>
      ))}
    </div>
  );
}
