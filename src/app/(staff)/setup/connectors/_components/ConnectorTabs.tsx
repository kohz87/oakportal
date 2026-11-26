"use client";

import { useRouter } from "next/navigation";
import { Tabs } from "@/components/ui";

export interface ConnectorTabsProps {
  current: "connectors" | "usage";
}

// Switches between the connectors and the usage log. The tab lives in the URL.
export function ConnectorTabs({ current }: ConnectorTabsProps) {
  const router = useRouter();
  return (
    <Tabs
      label="Connectors views"
      items={[
        { value: "connectors", label: "Connectors" },
        { value: "usage", label: "Usage log" },
      ]}
      value={current}
      onChange={(value) => router.replace(value === "usage" ? "/setup/connectors?tab=usage" : "/setup/connectors")}
    />
  );
}
