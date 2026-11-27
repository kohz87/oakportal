"use client";

import { PriorityNav } from "@/components/shell/PriorityNav";

export interface TabItem {
  value: string;
  label: string;
}

export interface TabsProps {
  items: readonly TabItem[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

// A tab row on one line; tabs that do not fit collapse into a More menu (the open tab always stays visible).
export function Tabs({ items, value, onChange, label }: TabsProps) {
  return (
    <PriorityNav
      className="tabs"
      role="tablist"
      aria-label={label}
      items={items.map((item) => {
        const on = item.value === value;
        return {
          key: item.value,
          active: on,
          render: (inMenu: boolean) => (
            <button
              type="button"
              role={inMenu ? "menuitem" : "tab"}
              aria-selected={inMenu ? undefined : on}
              data-text={inMenu ? undefined : item.label}
              className={on && !inMenu ? "on" : undefined}
              onClick={() => onChange(item.value)}
            >
              {item.label}
            </button>
          ),
        };
      })}
    />
  );
}
