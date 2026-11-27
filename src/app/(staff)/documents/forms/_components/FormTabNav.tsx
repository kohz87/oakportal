"use client";

import { useRouter } from "next/navigation";
import { PriorityNav } from "@/components/shell/PriorityNav";

export interface FormTabNavItem {
  value: string;
  label: string;
  href: string;
}

// The tab row on a form page. Tabs are buttons (as in the mockup) that move to their URL, so the open tab survives a reload.
// Tabs that do not fit collapse into a More menu.
export function FormTabNav({ items, active }: { items: readonly FormTabNavItem[]; active: string }) {
  const router = useRouter();
  return (
    <PriorityNav
      className="tabs"
      role="tablist"
      items={items.map((item) => ({
        key: item.value,
        active: active === item.value,
        render: (inMenu: boolean) => (
          <button
            type="button"
            role={inMenu ? "menuitem" : "tab"}
            aria-selected={inMenu ? undefined : active === item.value}
            data-text={inMenu ? undefined : item.label}
            className={active === item.value && !inMenu ? "on" : undefined}
            onClick={() => router.push(item.href)}
          >
            {item.label}
          </button>
        ),
      }))}
    />
  );
}
