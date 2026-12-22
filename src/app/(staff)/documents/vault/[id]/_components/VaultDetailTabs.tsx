"use client";

import type { ReactNode } from "react";
import { Tabs, type TabItem } from "@/components/ui";
import { useTabKey } from "@/components/ui/use-tab-key";
import { useTabMemory } from "@/components/ui/use-tab-memory";

export interface VaultDetailTabsProps {
  items: readonly TabItem[];
  panels: Record<string, ReactNode>;
}

// The four panels of the side column. Only the chosen panel is shown.
export function VaultDetailTabs({ items, panels }: VaultDetailTabsProps) {
  const first = items[0]?.value ?? "";
  // Kept for this tab, so Back from "Prepare for signing" shows the same panel.
  const [kept, setValue] = useTabMemory<string>(useTabKey("tab"), first);
  const value = items.some((item) => item.value === kept) ? kept : first;
  return (
    <>
      <Tabs items={items} value={value} onChange={setValue} label="Document details" />
      <div className="vault-tab-body">{panels[value] ?? null}</div>
    </>
  );
}
