"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SegmentedControl } from "@/components/ui";
import type { TaskViewMode } from "../_lib/read-task-list-filters";

export interface TaskViewToggleProps {
  view: TaskViewMode;
}

// Switches between the table and the board, keeping every other filter in the URL.
export function TaskViewToggle({ view }: TaskViewToggleProps) {
  const router = useRouter();
  const params = useSearchParams();

  function onChange(next: string) {
    const query = new URLSearchParams(params.toString());
    if (next === "board") query.set("view", "board");
    else query.delete("view");
    const text = query.toString();
    router.replace(text === "" ? "/tasks" : "/tasks?" + text, { scroll: false });
  }

  return (
    <SegmentedControl
      label="View"
      items={[
        { value: "table", label: "Table" },
        { value: "board", label: "Board" },
      ]}
      value={view}
      onChange={onChange}
    />
  );
}
