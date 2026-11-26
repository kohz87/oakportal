"use client";

import { useState, type ReactNode } from "react";
import { Tabs, type TabItem } from "@/components/ui";

export interface VaultDetailTabsProps {
  items: readonly TabItem[];
  panels: Record<string, ReactNode>;
}

// The four panels of the side column. Only the chosen panel is shown.
export function VaultDetailTabs({ items, panels }: VaultDetailTabsProps) {
  const [value, setValue] = useState(items[0]?.value ?? "");
  return (
    <>
      <Tabs items={items} value={value} onChange={setValue} label="Document details" />
      <div className="vault-tab-body">{panels[value] ?? null}</div>
    </>
  );
}
